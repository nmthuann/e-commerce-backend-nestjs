import { SupplierEntity } from 'src/modules/inventory/entities/supplier.entity';
import type { Seeder } from './run-seed';

const SUPPLIERS: Pick<
  SupplierEntity,
  'name' | 'phone' | 'email' | 'address'
>[] = [
  {
    name: 'Công ty Phân phối Thiết bị Di động Minh An',
    phone: '0281234567',
    email: 'sales@minhan.example.com',
    address: 'Quận 1, TP.HCM',
  },
  {
    name: 'Nhà phân phối Laptop Bình Minh',
    phone: '0247654321',
    email: 'order@binhminh.example.com',
    address: 'Cầu Giấy, Hà Nội',
  },
];

// Nhà cung cấp mẫu cho môi trường dev (upsert theo tên → chạy lại không tạo trùng)
export const supplierSeeder: Seeder = {
  name: 'suppliers',
  run: async (dataSource) => {
    await dataSource.getRepository(SupplierEntity).upsert(SUPPLIERS, ['name']);
  },
};
