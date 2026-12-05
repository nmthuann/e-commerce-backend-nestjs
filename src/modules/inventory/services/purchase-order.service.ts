import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { PageMetaDto } from 'src/common/dto/page-meta.dto';
import { PageDto } from 'src/common/dto/page.dto';
import { InventoryError } from 'src/constants/enums/errors.enum';
import { PurchaseOrderStatus } from 'src/constants/enums/purchase-order-status.enum';
import { formatCode, nextId } from 'src/common/utils/code.util';
import { ProductSkuService } from 'src/modules/products/services/product-sku.service';
import { toPublicUser } from 'src/modules/users/dto/user.dto';
import { UserEntity } from 'src/modules/users/entities/user.entity';
import {
  CreatePurchaseOrderDto,
  GetPurchaseOrdersQueryDto,
  PurchaseOrderDetailDto,
  PurchaseOrderItemDto,
  PurchaseOrderSummaryDto,
  UpdatePurchaseOrderDto,
} from '../dto/purchase-order.dto';
import { PurchaseOrderDetailEntity } from '../entities/purchase-order-detail.entity';
import { PurchaseOrderEntity } from '../entities/purchase-order.entity';
import { SupplierEntity } from '../entities/supplier.entity';

const PO_PREFIX = 'PO';

type PoTotals = {
  totalQuantity: number;
  totalAmount: number;
  received: number;
};

@Injectable()
export class PurchaseOrderService {
  constructor(
    @InjectRepository(PurchaseOrderEntity)
    private readonly poRepository: Repository<PurchaseOrderEntity>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly productSkuService: ProductSkuService,
  ) {}

  async findAll(
    query: GetPurchaseOrdersQueryDto,
  ): Promise<PageDto<PurchaseOrderSummaryDto>> {
    const qb = this.poRepository
      .createQueryBuilder('po')
      .innerJoinAndSelect('po.supplier', 'supplier')
      .leftJoinAndSelect('po.createdBy', 'createdBy');
    if (query.q) qb.andWhere('po.code ILIKE :q', { q: `%${query.q}%` });
    if (query.status)
      qb.andWhere('po.status = :status', { status: query.status });
    if (query.supplierId) {
      qb.andWhere('supplier.id = :supplierId', {
        supplierId: query.supplierId,
      });
    }

    const [orders, itemCount] = await qb
      .orderBy('po.id', query.order ?? 'DESC')
      .skip(query.skip)
      .take(query.take)
      .getManyAndCount();

    const totals = await this.getTotals(orders.map((po) => po.id));
    const items = orders.map((po) => this.toSummary(po, totals.get(po.id)));
    return new PageDto(
      items,
      new PageMetaDto({ pageOptionsDto: query, itemCount }),
    );
  }

  async findDetail(id: number): Promise<PurchaseOrderDetailDto> {
    const po = await this.poRepository.findOne({
      where: { id },
      relations: {
        supplier: true,
        createdBy: true,
        details: { productSku: true },
        receipts: true,
      },
    });
    if (!po)
      throw new NotFoundException(InventoryError.PURCHASE_ORDER_NOT_FOUND);

    const [totals, receivedBySku, serialsByReceipt] = await Promise.all([
      this.getTotals([po.id]),
      this.getReceivedBySku(po.id),
      this.countSerialsByReceipt((po.receipts ?? []).map((r) => r.id)),
    ]);

    return {
      ...this.toSummary(po, totals.get(po.id)),
      items: (po.details ?? [])
        .sort((a, b) => a.productSkuId - b.productSkuId)
        .map((detail) => ({
          sku: {
            id: detail.productSku.id,
            skuCode: detail.productSku.skuCode,
            name: detail.productSku.name,
          },
          quantity: detail.quantity,
          unitCost: detail.unitCost,
          lineTotal: Math.round(detail.quantity * detail.unitCost * 100) / 100,
          receivedQuantity: receivedBySku.get(detail.productSkuId) ?? 0,
        })),
      receipts: (po.receipts ?? [])
        .sort((a, b) => a.id - b.id)
        .map((receipt) => ({
          id: receipt.id,
          code: receipt.code,
          receivedAt: receipt.receivedAt,
          serialCount: serialsByReceipt.get(receipt.id) ?? 0,
        })),
    };
  }

  /** Tạo đơn ở trạng thái DRAFT */
  async create(
    data: CreatePurchaseOrderDto,
    actorId: string,
  ): Promise<PurchaseOrderDetailDto> {
    const id = await this.dataSource.transaction(async (manager) => {
      const supplier = await this.getActiveSupplier(data.supplierId, manager);
      await this.assertItems(data.items, manager);

      const poId = await nextId(manager, 'purchase_orders');
      await manager.insert(PurchaseOrderEntity, {
        id: poId,
        code: formatCode(PO_PREFIX, poId),
        supplier,
        note: data.note,
        status: PurchaseOrderStatus.DRAFT,
        createdBy: { id: actorId } as UserEntity,
      });
      await this.insertItems(poId, data.items, manager);
      return poId;
    });
    return this.findDetail(id);
  }

  /** Sửa khi còn DRAFT; items (nếu gửi) thay toàn bộ danh sách SKU */
  async update(
    id: number,
    data: UpdatePurchaseOrderDto,
  ): Promise<PurchaseOrderDetailDto> {
    await this.dataSource.transaction(async (manager) => {
      const po = await manager.findOne(PurchaseOrderEntity, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!po)
        throw new NotFoundException(InventoryError.PURCHASE_ORDER_NOT_FOUND);
      if (po.status !== PurchaseOrderStatus.DRAFT) {
        throw new BadRequestException(InventoryError.PURCHASE_ORDER_NOT_DRAFT);
      }

      if (data.supplierId !== undefined) {
        po.supplier = await this.getActiveSupplier(data.supplierId, manager);
      }
      if (data.note !== undefined) po.note = data.note;
      await manager.save(PurchaseOrderEntity, po);

      if (data.items !== undefined) {
        await this.assertItems(data.items, manager);
        await manager.delete(PurchaseOrderDetailEntity, {
          purchaseOrderId: id,
        });
        await this.insertItems(id, data.items, manager);
      }
    });
    return this.findDetail(id);
  }

  /** DRAFT → ORDERED: đã gửi đơn cho nhà cung cấp, bắt đầu nhận hàng được */
  async confirm(id: number): Promise<PurchaseOrderDetailDto> {
    // UPDATE có điều kiện trạng thái → 2 request đồng thời không cùng xác nhận được
    const result = await this.poRepository.update(
      { id, status: PurchaseOrderStatus.DRAFT },
      { status: PurchaseOrderStatus.ORDERED, orderedAt: new Date() },
    );
    if (!result.affected)
      await this.throwStatusError(id, InventoryError.PURCHASE_ORDER_NOT_DRAFT);
    return this.findDetail(id);
  }

  /** Hủy khi chưa nhập hàng (DRAFT / ORDERED) */
  async cancel(id: number): Promise<PurchaseOrderDetailDto> {
    const result = await this.poRepository.update(
      {
        id,
        status: In([PurchaseOrderStatus.DRAFT, PurchaseOrderStatus.ORDERED]),
      },
      { status: PurchaseOrderStatus.CANCELLED },
    );
    if (!result.affected) {
      await this.throwStatusError(
        id,
        InventoryError.PURCHASE_ORDER_NOT_CANCELLABLE,
      );
    }
    return this.findDetail(id);
  }

  /** Số serial đã nhập theo SKU của 1 đơn (dùng chung với phiếu nhập) */
  async getReceivedBySku(
    poId: number,
    manager?: EntityManager,
  ): Promise<Map<number, number>> {
    const rows: { product_sku_id: number; received: number }[] = await (
      manager ?? this.dataSource
    ).query(
      `SELECT s.product_sku_id, COUNT(*)::int AS received
         FROM product_serials s
         JOIN warehouse_receipts r ON r.id = s.warehouse_receipt_id
        WHERE r.purchase_order_id = $1
        GROUP BY s.product_sku_id`,
      [poId],
    );
    return new Map(rows.map((row) => [row.product_sku_id, row.received]));
  }

  private async getActiveSupplier(id: number, manager: EntityManager) {
    const supplier = await manager.findOneBy(SupplierEntity, { id });
    if (!supplier)
      throw new NotFoundException(InventoryError.SUPPLIER_NOT_FOUND);
    if (!supplier.isActive)
      throw new BadRequestException(InventoryError.SUPPLIER_INACTIVE);
    return supplier;
  }

  private async assertItems(
    items: PurchaseOrderItemDto[],
    manager: EntityManager,
  ) {
    const skuIds = items.map((item) => item.skuId);
    const duplicates = skuIds.filter(
      (id, index) => skuIds.indexOf(id) !== index,
    );
    if (duplicates.length) {
      throw new BadRequestException(
        `${InventoryError.DUPLICATE_SKU}: ${[...new Set(duplicates)].join(', ')}`,
      );
    }
    const found = new Set(
      (await this.productSkuService.findByIds(skuIds, manager)).map(
        (sku) => sku.id,
      ),
    );
    const missing = skuIds.filter((id) => !found.has(id));
    if (missing.length) {
      throw new NotFoundException(
        `${InventoryError.SKU_NOT_FOUND}: ${missing.join(', ')}`,
      );
    }
  }

  private insertItems(
    poId: number,
    items: PurchaseOrderItemDto[],
    manager: EntityManager,
  ) {
    return manager.insert(
      PurchaseOrderDetailEntity,
      items.map((item) => ({
        purchaseOrderId: poId,
        productSkuId: item.skuId,
        quantity: item.quantity,
        unitCost: item.unitCost,
      })),
    );
  }

  private async throwStatusError(id: number, message: string): Promise<never> {
    if (!(await this.poRepository.existsBy({ id }))) {
      throw new NotFoundException(InventoryError.PURCHASE_ORDER_NOT_FOUND);
    }
    throw new BadRequestException(message);
  }

  /** Tổng số lượng, tổng tiền, số đã nhập của nhiều đơn (2 query, không N+1) */
  private async getTotals(poIds: number[]): Promise<Map<number, PoTotals>> {
    const totals = new Map<number, PoTotals>();
    if (poIds.length === 0) return totals;

    const [amounts, received]: [
      { id: number; total_quantity: number; total_amount: string }[],
      { id: number; received: number }[],
    ] = await Promise.all([
      this.dataSource.query(
        `SELECT purchase_order_id AS id, SUM(quantity)::int AS total_quantity,
                SUM(quantity * unit_cost) AS total_amount
           FROM purchase_order_details
          WHERE purchase_order_id = ANY($1)
          GROUP BY purchase_order_id`,
        [poIds],
      ),
      this.dataSource.query(
        `SELECT r.purchase_order_id AS id, COUNT(s.id)::int AS received
           FROM warehouse_receipts r
           JOIN product_serials s ON s.warehouse_receipt_id = r.id
          WHERE r.purchase_order_id = ANY($1)
          GROUP BY r.purchase_order_id`,
        [poIds],
      ),
    ]);
    for (const row of amounts) {
      totals.set(row.id, {
        totalQuantity: row.total_quantity,
        totalAmount: Number(row.total_amount),
        received: 0,
      });
    }
    for (const row of received) {
      const total = totals.get(row.id);
      if (total) total.received = row.received;
    }
    return totals;
  }

  private async countSerialsByReceipt(
    receiptIds: number[],
  ): Promise<Map<number, number>> {
    if (receiptIds.length === 0) return new Map();
    const rows: { id: number; count: number }[] = await this.dataSource.query(
      `SELECT warehouse_receipt_id AS id, COUNT(*)::int AS count
         FROM product_serials
        WHERE warehouse_receipt_id = ANY($1)
        GROUP BY warehouse_receipt_id`,
      [receiptIds],
    );
    return new Map(rows.map((row) => [row.id, row.count]));
  }

  private toSummary(
    po: PurchaseOrderEntity,
    totals?: PoTotals,
  ): PurchaseOrderSummaryDto {
    return {
      id: po.id,
      code: po.code,
      status: po.status,
      supplier: { id: po.supplier.id, name: po.supplier.name },
      note: po.note,
      orderedAt: po.orderedAt,
      createdAt: po.createdAt,
      createdBy: toPublicUser(po.createdBy),
      totalQuantity: totals?.totalQuantity ?? 0,
      receivedQuantity: totals?.received ?? 0,
      totalAmount: totals?.totalAmount ?? 0,
    };
  }
}
