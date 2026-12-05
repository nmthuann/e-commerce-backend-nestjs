import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { BaseEntity } from 'src/common/entities/base.entity';
import { SerialStatus } from 'src/constants/enums/serial-status.enum';
import { decimalTransformer } from 'src/common/utils/decimal.transformer';
import { OrderDetailEntity } from 'src/modules/orders/order/domain/entities/order-detail.entity';
import { ProductSkuEntity } from 'src/modules/products/entities/product-sku.entity';
import { WarehouseReceiptEntity } from './warehouse-receipt.entity';

// 1 máy thực tế = 1 serial = 1 dòng chi tiết phiếu nhập.
// Tồn kho SKU = số serial AVAILABLE (không lưu cột số lượng).
@Entity({ name: 'product_serials' })
@Index(['productSkuId', 'status'])
export class ProductSerialEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Số serial / IMEI, lưu chữ in hoa */
  @Column({ name: 'serial_number', type: 'varchar', length: 100, unique: true })
  serialNumber: string;

  @Column({ name: 'product_sku_id', type: 'integer' })
  productSkuId: number;

  @ManyToOne(() => ProductSkuEntity, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'product_sku_id' })
  productSku?: ProductSkuEntity;

  @Column({ name: 'warehouse_receipt_id', type: 'integer' })
  warehouseReceiptId: number;

  @ManyToOne(() => WarehouseReceiptEntity, (receipt) => receipt.serials, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'warehouse_receipt_id' })
  warehouseReceipt?: WarehouseReceiptEntity;

  /** Giá nhập, lấy từ chi tiết đơn đặt hàng lúc nhập kho */
  @Column({
    name: 'unit_cost',
    type: 'numeric',
    precision: 14,
    scale: 2,
    transformer: decimalTransformer,
  })
  unitCost: number;

  @Column({ type: 'varchar', length: 20, default: SerialStatus.AVAILABLE })
  status: SerialStatus;

  @OneToOne(() => OrderDetailEntity, (orderDetail) => orderDetail.productSerial)
  orderDetail?: OrderDetailEntity;
}
