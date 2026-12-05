import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { PageMetaDto } from 'src/common/dto/page-meta.dto';
import { PageDto } from 'src/common/dto/page.dto';
import { InventoryError } from 'src/constants/enums/errors.enum';
import { PurchaseOrderStatus } from 'src/constants/enums/purchase-order-status.enum';
import { SerialStatus } from 'src/constants/enums/serial-status.enum';
import { formatCode, nextId } from 'src/common/utils/code.util';
import { toPublicUser } from 'src/modules/users/dto/user.dto';
import { UserEntity } from 'src/modules/users/entities/user.entity';
import {
  CreateWarehouseReceiptDto,
  GetWarehouseReceiptsQueryDto,
  WarehouseReceiptDetailDto,
  WarehouseReceiptLineDto,
  WarehouseReceiptSummaryDto,
} from '../dto/warehouse-receipt.dto';
import { ProductSerialEntity } from '../entities/product-serial.entity';
import { PurchaseOrderDetailEntity } from '../entities/purchase-order-detail.entity';
import { PurchaseOrderEntity } from '../entities/purchase-order.entity';
import { WarehouseReceiptEntity } from '../entities/warehouse-receipt.entity';
import { PurchaseOrderService } from './purchase-order.service';

const RECEIPT_PREFIX = 'WR';

const RECEIVABLE_STATUSES = [
  PurchaseOrderStatus.ORDERED,
  PurchaseOrderStatus.PARTIAL,
];

const findDuplicates = <T>(values: T[]): T[] => [
  ...new Set(values.filter((value, index) => values.indexOf(value) !== index)),
];

@Injectable()
export class WarehouseReceiptService {
  constructor(
    @InjectRepository(WarehouseReceiptEntity)
    private readonly receiptRepository: Repository<WarehouseReceiptEntity>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly purchaseOrderService: PurchaseOrderService,
  ) {}

  async findAll(
    query: GetWarehouseReceiptsQueryDto,
  ): Promise<PageDto<WarehouseReceiptSummaryDto>> {
    const qb = this.receiptRepository
      .createQueryBuilder('receipt')
      .innerJoinAndSelect('receipt.purchaseOrder', 'po')
      .innerJoinAndSelect('po.supplier', 'supplier')
      .leftJoinAndSelect('receipt.receivedBy', 'receivedBy')
      .loadRelationCountAndMap('receipt.serialCount', 'receipt.serials');
    if (query.q) qb.andWhere('receipt.code ILIKE :q', { q: `%${query.q}%` });
    if (query.purchaseOrderId) {
      qb.andWhere('po.id = :poId', { poId: query.purchaseOrderId });
    }

    const [receipts, itemCount] = await qb
      .orderBy('receipt.id', query.order ?? 'DESC')
      .skip(query.skip)
      .take(query.take)
      .getManyAndCount();

    const items = receipts.map((receipt) =>
      this.toSummary(
        receipt,
        (receipt as WarehouseReceiptEntity & { serialCount: number })
          .serialCount,
      ),
    );
    return new PageDto(
      items,
      new PageMetaDto({ pageOptionsDto: query, itemCount }),
    );
  }

  async findDetail(id: number): Promise<WarehouseReceiptDetailDto> {
    const receipt = await this.receiptRepository.findOne({
      where: { id },
      relations: {
        purchaseOrder: { supplier: true },
        receivedBy: true,
        serials: { productSku: true },
      },
    });
    if (!receipt)
      throw new NotFoundException(InventoryError.WAREHOUSE_RECEIPT_NOT_FOUND);

    // Gom serial theo SKU → 1 dòng / SKU
    const lines = new Map<number, WarehouseReceiptLineDto>();
    for (const serial of (receipt.serials ?? []).sort((a, b) =>
      a.serialNumber.localeCompare(b.serialNumber),
    )) {
      const line = lines.get(serial.productSkuId) ?? {
        sku: {
          id: serial.productSku.id,
          skuCode: serial.productSku.skuCode,
          name: serial.productSku.name,
        },
        unitCost: serial.unitCost,
        quantity: 0,
        serials: [],
      };
      line.quantity++;
      line.serials.push({
        id: serial.id,
        serialNumber: serial.serialNumber,
        status: serial.status,
      });
      lines.set(serial.productSkuId, line);
    }

    return {
      ...this.toSummary(receipt, receipt.serials?.length ?? 0),
      items: [...lines.values()].sort((a, b) => a.sku.id - b.sku.id),
    };
  }

  /**
   * Lập phiếu nhập trên đơn đặt hàng: 1 transaction tạo phiếu + N product_serial (AVAILABLE).
   * Khóa dòng đơn đặt hàng để 2 phiếu nhập đồng thời không vượt số lượng đặt.
   */
  async create(
    data: CreateWarehouseReceiptDto,
    actorId: string,
  ): Promise<WarehouseReceiptDetailDto> {
    const id = await this.dataSource.transaction(async (manager) => {
      const po = await manager.findOne(PurchaseOrderEntity, {
        where: { id: data.purchaseOrderId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!po)
        throw new NotFoundException(InventoryError.PURCHASE_ORDER_NOT_FOUND);
      if (!RECEIVABLE_STATUSES.includes(po.status)) {
        throw new BadRequestException(
          InventoryError.PURCHASE_ORDER_NOT_RECEIVABLE,
        );
      }

      const details = await manager.findBy(PurchaseOrderDetailEntity, {
        purchaseOrderId: po.id,
      });
      const detailBySku = new Map(details.map((d) => [d.productSkuId, d]));

      // 1. Mỗi SKU 1 dòng và phải có trong đơn
      const duplicateSkus = findDuplicates(
        data.items.map((item) => item.skuId),
      );
      if (duplicateSkus.length) {
        throw new BadRequestException(
          `${InventoryError.DUPLICATE_SKU}: ${duplicateSkus.join(', ')}`,
        );
      }
      const notInPo = data.items.filter((item) => !detailBySku.has(item.skuId));
      if (notInPo.length) {
        throw new BadRequestException(
          `${InventoryError.SKU_NOT_IN_PURCHASE_ORDER}: ${notInPo.map((i) => i.skuId).join(', ')}`,
        );
      }

      // 2. Serial không lặp trong phiếu và chưa có trong kho
      const serialNumbers = data.items.flatMap((item) => item.serials);
      const duplicateSerials = findDuplicates(serialNumbers);
      if (duplicateSerials.length) {
        throw new BadRequestException(
          `${InventoryError.DUPLICATE_SERIAL_IN_REQUEST}: ${duplicateSerials.join(', ')}`,
        );
      }
      const existing = await manager.find(ProductSerialEntity, {
        select: { serialNumber: true },
        where: { serialNumber: In(serialNumbers) },
      });
      if (existing.length) {
        throw new ConflictException(
          `${InventoryError.SERIAL_ALREADY_EXISTS}: ${existing.map((s) => s.serialNumber).join(', ')}`,
        );
      }

      // 3. Đã nhập + nhập lần này <= số lượng đặt
      const received = await this.purchaseOrderService.getReceivedBySku(
        po.id,
        manager,
      );
      const exceeded = data.items.filter(
        (item) =>
          (received.get(item.skuId) ?? 0) + item.serials.length >
          detailBySku.get(item.skuId).quantity,
      );
      if (exceeded.length) {
        throw new BadRequestException(
          `${InventoryError.EXCEEDS_ORDERED_QUANTITY}: ` +
            exceeded
              .map((item) => {
                const ordered = detailBySku.get(item.skuId).quantity;
                const done = received.get(item.skuId) ?? 0;
                return `SKU ${item.skuId} (đặt ${ordered}, đã nhập ${done}, nhập thêm ${item.serials.length})`;
              })
              .join('; '),
        );
      }

      // 4. Tạo phiếu + serial (giá nhập lấy từ đơn đặt hàng)
      const receiptId = await nextId(manager, 'warehouse_receipts');
      await manager.insert(WarehouseReceiptEntity, {
        id: receiptId,
        code: formatCode(RECEIPT_PREFIX, receiptId),
        purchaseOrder: { id: po.id } as PurchaseOrderEntity,
        receivedBy: { id: actorId } as UserEntity,
        note: data.note,
      });
      // Trùng serial do request đồng thời → unique constraint → AllExceptionsFilter trả 409
      await manager.insert(
        ProductSerialEntity,
        data.items.flatMap((item) =>
          item.serials.map((serialNumber) => ({
            serialNumber,
            productSkuId: item.skuId,
            warehouseReceiptId: receiptId,
            unitCost: detailBySku.get(item.skuId).unitCost,
            status: SerialStatus.AVAILABLE,
          })),
        ),
      );

      // 5. Cập nhật trạng thái đơn: nhập đủ mọi SKU → RECEIVED, còn thiếu → PARTIAL
      for (const item of data.items) {
        received.set(
          item.skuId,
          (received.get(item.skuId) ?? 0) + item.serials.length,
        );
      }
      const fullyReceived = details.every(
        (d) => (received.get(d.productSkuId) ?? 0) >= d.quantity,
      );
      await manager.update(
        PurchaseOrderEntity,
        { id: po.id },
        {
          status: fullyReceived
            ? PurchaseOrderStatus.RECEIVED
            : PurchaseOrderStatus.PARTIAL,
        },
      );
      return receiptId;
    });
    return this.findDetail(id);
  }

  private toSummary(
    receipt: WarehouseReceiptEntity,
    serialCount: number,
  ): WarehouseReceiptSummaryDto {
    return {
      id: receipt.id,
      code: receipt.code,
      purchaseOrder: {
        id: receipt.purchaseOrder.id,
        code: receipt.purchaseOrder.code,
      },
      supplier: {
        id: receipt.purchaseOrder.supplier.id,
        name: receipt.purchaseOrder.supplier.name,
      },
      receivedBy: toPublicUser(receipt.receivedBy),
      receivedAt: receipt.receivedAt,
      note: receipt.note,
      serialCount,
    };
  }
}
