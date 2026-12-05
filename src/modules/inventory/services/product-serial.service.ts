import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, SelectQueryBuilder } from 'typeorm';
import { PageMetaDto } from 'src/common/dto/page-meta.dto';
import { PageDto } from 'src/common/dto/page.dto';
import { InventoryError } from 'src/constants/enums/errors.enum';
import { SerialStatus } from 'src/constants/enums/serial-status.enum';
import {
  GetInventoryQueryDto,
  GetSerialsQueryDto,
  InventoryItemDto,
  SerialDto,
} from '../dto/product-serial.dto';
import { normalizeSerial } from '../dto/warehouse-receipt.dto';
import { ProductSerialEntity } from '../entities/product-serial.entity';

type InventoryRow = {
  sku_id: number;
  sku_code: string;
  sku_name: string;
  sku_is_active: boolean;
  product_id: number;
  product_name: string;
  available: number;
  reserved: number;
  sold: number;
  returned: number;
  total: number;
};

@Injectable()
export class ProductSerialService {
  constructor(
    @InjectRepository(ProductSerialEntity)
    private readonly serialRepository: Repository<ProductSerialEntity>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async findAll(query: GetSerialsQueryDto): Promise<PageDto<SerialDto>> {
    const qb = this.baseQuery();
    if (query.q)
      qb.andWhere('serial.serialNumber LIKE :q', { q: `%${query.q}%` });
    if (query.skuId)
      qb.andWhere('serial.productSkuId = :skuId', { skuId: query.skuId });
    if (query.status)
      qb.andWhere('serial.status = :status', { status: query.status });
    if (query.receiptId) {
      qb.andWhere('serial.warehouseReceiptId = :receiptId', {
        receiptId: query.receiptId,
      });
    }

    const [serials, itemCount] = await qb
      .orderBy('serial.createdAt', query.order ?? 'DESC')
      .addOrderBy('serial.serialNumber', 'ASC')
      .skip(query.skip)
      .take(query.take)
      .getManyAndCount();
    return new PageDto(
      serials.map((serial) => this.toDto(serial)),
      new PageMetaDto({ pageOptionsDto: query, itemCount }),
    );
  }

  /** Tra cứu 1 máy theo serial / IMEI: SKU, sản phẩm, phiếu nhập, nhà cung cấp, trạng thái */
  async findBySerialNumber(serialNumber: string): Promise<SerialDto> {
    const serial = await this.baseQuery()
      .where('serial.serialNumber = :serialNumber', {
        serialNumber: normalizeSerial(serialNumber),
      })
      .getOne();
    if (!serial) throw new NotFoundException(InventoryError.SERIAL_NOT_FOUND);
    return this.toDto(serial);
  }

  /**
   * Báo cáo tồn kho theo SKU: đếm serial theo trạng thái (1 query + 1 query đếm).
   * Đọc bảng product_skus / products để hiện tên — báo cáo chỉ đọc, không sửa dữ liệu domain product.
   */
  async getInventory(
    query: GetInventoryQueryDto,
  ): Promise<PageDto<InventoryItemDto>> {
    const params: unknown[] = [
      SerialStatus.AVAILABLE,
      SerialStatus.RESERVED,
      SerialStatus.SOLD,
      SerialStatus.RETURNED,
    ];
    const param = (value: unknown) => `$${params.push(value)}`;
    let where = '';
    if (query.q) {
      const q = param(`%${query.q}%`);
      where = `WHERE (sku.sku_code ILIKE ${q} OR sku.name ILIKE ${q} OR p.name ILIKE ${q})`;
    }
    const having =
      query.maxAvailable !== undefined
        ? `HAVING COUNT(ps.id) FILTER (WHERE ps.status = $1) <= ${param(query.maxAvailable)}`
        : '';

    const grouped = `
      SELECT sku.id AS sku_id, sku.sku_code, sku.name AS sku_name, sku.is_active AS sku_is_active,
             p.id AS product_id, p.name AS product_name,
             COUNT(ps.id) FILTER (WHERE ps.status = $1)::int AS available,
             COUNT(ps.id) FILTER (WHERE ps.status = $2)::int AS reserved,
             COUNT(ps.id) FILTER (WHERE ps.status = $3)::int AS sold,
             COUNT(ps.id) FILTER (WHERE ps.status = $4)::int AS returned,
             COUNT(ps.id)::int AS total
        FROM product_skus sku
        JOIN spu_sku_mapping m ON m.sku_id = sku.id
        JOIN products p ON p.id = m.spu_id
        LEFT JOIN product_serials ps ON ps.product_sku_id = sku.id
        ${where}
       GROUP BY sku.id, p.id
       ${having}`;

    const [{ count }] = await this.dataSource.query(
      `SELECT COUNT(*)::int AS count FROM (${grouped}) t`,
      params,
    );
    const rows: InventoryRow[] = await this.dataSource.query(
      `${grouped} ORDER BY available ASC, sku.id ASC LIMIT ${param(query.take)} OFFSET ${param(query.skip)}`,
      params,
    );

    const items: InventoryItemDto[] = rows.map((row) => ({
      sku: {
        id: row.sku_id,
        skuCode: row.sku_code,
        name: row.sku_name,
        isActive: row.sku_is_active,
      },
      product: { id: row.product_id, name: row.product_name },
      available: row.available,
      reserved: row.reserved,
      sold: row.sold,
      returned: row.returned,
      total: row.total,
    }));
    return new PageDto(
      items,
      new PageMetaDto({ pageOptionsDto: query, itemCount: count }),
    );
  }

  private baseQuery(): SelectQueryBuilder<ProductSerialEntity> {
    return this.serialRepository
      .createQueryBuilder('serial')
      .innerJoinAndSelect('serial.productSku', 'sku')
      .innerJoinAndSelect('sku.spuSkuMapping', 'mapping')
      .innerJoinAndSelect('mapping.spu', 'product')
      .innerJoinAndSelect('serial.warehouseReceipt', 'receipt')
      .innerJoinAndSelect('receipt.purchaseOrder', 'po')
      .innerJoinAndSelect('po.supplier', 'supplier');
  }

  private toDto(serial: ProductSerialEntity): SerialDto {
    const sku = serial.productSku;
    const receipt = serial.warehouseReceipt;
    const product = sku.spuSkuMapping.spu;
    return {
      id: serial.id,
      serialNumber: serial.serialNumber,
      status: serial.status,
      unitCost: serial.unitCost,
      sku: { id: sku.id, skuCode: sku.skuCode, name: sku.name },
      product: { id: product.id, name: product.name },
      receipt: {
        id: receipt.id,
        code: receipt.code,
        receivedAt: receipt.receivedAt,
      },
      purchaseOrder: {
        id: receipt.purchaseOrder.id,
        code: receipt.purchaseOrder.code,
      },
      supplier: {
        id: receipt.purchaseOrder.supplier.id,
        name: receipt.purchaseOrder.supplier.name,
      },
      createdAt: serial.createdAt,
      updatedAt: serial.updatedAt,
    };
  }
}
