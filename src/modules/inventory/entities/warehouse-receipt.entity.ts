import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserEntity } from 'src/modules/users/entities/user.entity';
import { ProductSerialEntity } from './product-serial.entity';
import { PurchaseOrderEntity } from './purchase-order.entity';

// Phiếu nhập kho, lập trên 1 đơn đặt hàng (1 PO : N phiếu). Chi tiết phiếu = các product_serial.
// Phiếu nhập không sửa / không xóa → không có updated_at.
@Entity({ name: 'warehouse_receipts' })
export class WarehouseReceiptEntity {
  @PrimaryGeneratedColumn()
  id: number;

  /** Mã phiếu, sinh từ id: WR000001 */
  @Column({ type: 'varchar', length: 20, unique: true })
  code: string;

  @ManyToOne(() => PurchaseOrderEntity, (po) => po.receipts, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'purchase_order_id' })
  purchaseOrder: PurchaseOrderEntity;

  @ManyToOne(() => UserEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'received_by' })
  receivedBy?: UserEntity | null;

  @Column({ name: 'received_at', type: 'timestamptz', default: () => 'now()' })
  receivedAt: Date;

  @Column({ type: 'text', nullable: true })
  note?: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @OneToMany(() => ProductSerialEntity, (serial) => serial.warehouseReceipt)
  serials?: ProductSerialEntity[];
}
