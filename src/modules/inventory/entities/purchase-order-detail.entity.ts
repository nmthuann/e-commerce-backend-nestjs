import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { decimalTransformer } from 'src/common/utils/decimal.transformer';
import { ProductSkuEntity } from 'src/modules/products/entities/product-sku.entity';
import { PurchaseOrderEntity } from './purchase-order.entity';

// Chi tiết đơn đặt hàng = SKU + số lượng đặt + giá nhập (số lượng đã nhập tính từ serial)
@Entity({ name: 'purchase_order_details' })
export class PurchaseOrderDetailEntity {
  @PrimaryColumn({ name: 'purchase_order_id', type: 'integer' })
  purchaseOrderId: number;

  @PrimaryColumn({ name: 'product_sku_id', type: 'integer' })
  productSkuId: number;

  @Column({ type: 'integer' })
  quantity: number;

  @Column({
    name: 'unit_cost',
    type: 'numeric',
    precision: 14,
    scale: 2,
    transformer: decimalTransformer,
  })
  unitCost: number;

  @ManyToOne(() => PurchaseOrderEntity, (po) => po.details, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'purchase_order_id' })
  purchaseOrder?: PurchaseOrderEntity;

  @ManyToOne(() => ProductSkuEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'product_sku_id' })
  productSku?: ProductSkuEntity;
}
