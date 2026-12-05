import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductsModule } from '../products/products.module';
import { ProductSerialController } from './controllers/product-serial.controller';
import { PurchaseOrderController } from './controllers/purchase-order.controller';
import { SupplierController } from './controllers/supplier.controller';
import { WarehouseReceiptController } from './controllers/warehouse-receipt.controller';
import { ProductSerialEntity } from './entities/product-serial.entity';
import { PurchaseOrderDetailEntity } from './entities/purchase-order-detail.entity';
import { PurchaseOrderEntity } from './entities/purchase-order.entity';
import { SupplierEntity } from './entities/supplier.entity';
import { WarehouseReceiptEntity } from './entities/warehouse-receipt.entity';
import { ProductSerialService } from './services/product-serial.service';
import { PurchaseOrderService } from './services/purchase-order.service';
import { SupplierService } from './services/supplier.service';
import { WarehouseReceiptService } from './services/warehouse-receipt.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SupplierEntity,
      PurchaseOrderEntity,
      PurchaseOrderDetailEntity,
      WarehouseReceiptEntity,
      ProductSerialEntity,
    ]),
    // ProductSkuService: kiểm tra SKU khi lập đơn đặt hàng
    ProductsModule,
  ],
  controllers: [
    SupplierController,
    PurchaseOrderController,
    WarehouseReceiptController,
    ProductSerialController,
  ],
  providers: [
    SupplierService,
    PurchaseOrderService,
    WarehouseReceiptService,
    ProductSerialService,
  ],
  // Module đơn hàng (P5) tra cứu / giữ chỗ serial
  exports: [ProductSerialService],
})
export class InventoryModule {}
