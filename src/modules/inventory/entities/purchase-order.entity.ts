import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { BaseEntity } from 'src/common/entities/base.entity';
import { PurchaseOrderStatus } from 'src/constants/enums/purchase-order-status.enum';
import { UserEntity } from 'src/modules/users/entities/user.entity';
import { PurchaseOrderDetailEntity } from './purchase-order-detail.entity';
import { SupplierEntity } from './supplier.entity';
import { WarehouseReceiptEntity } from './warehouse-receipt.entity';

// Đơn đặt hàng nhà cung cấp: chi tiết là danh sách SKU + số lượng + giá nhập
@Entity({ name: 'purchase_orders' })
export class PurchaseOrderEntity extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  /** Mã đơn, sinh từ id: PO000001 */
  @Column({ type: 'varchar', length: 20, unique: true })
  code: string;

  @ManyToOne(() => SupplierEntity, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'supplier_id' })
  supplier: SupplierEntity;

  @Column({ type: 'varchar', length: 20, default: PurchaseOrderStatus.DRAFT })
  status: PurchaseOrderStatus;

  @Column({ type: 'text', nullable: true })
  note?: string;

  /** Thời điểm xác nhận gửi đơn cho nhà cung cấp (DRAFT → ORDERED) */
  @Column({ name: 'ordered_at', type: 'timestamptz', nullable: true })
  orderedAt?: Date | null;

  @ManyToOne(() => UserEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'created_by' })
  createdBy?: UserEntity | null;

  @OneToMany(() => PurchaseOrderDetailEntity, (detail) => detail.purchaseOrder)
  details?: PurchaseOrderDetailEntity[];

  @OneToMany(() => WarehouseReceiptEntity, (receipt) => receipt.purchaseOrder)
  receipts?: WarehouseReceiptEntity[];
}
