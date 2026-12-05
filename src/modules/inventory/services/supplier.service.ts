import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InventoryError } from 'src/constants/enums/errors.enum';
import {
  CreateSupplierDto,
  GetSuppliersQueryDto,
  UpdateSupplierDto,
} from '../dto/supplier.dto';
import { SupplierEntity } from '../entities/supplier.entity';

@Injectable()
export class SupplierService {
  constructor(
    @InjectRepository(SupplierEntity)
    private readonly supplierRepository: Repository<SupplierEntity>,
  ) {}

  findAll(query: GetSuppliersQueryDto): Promise<SupplierEntity[]> {
    const qb = this.supplierRepository
      .createQueryBuilder('supplier')
      .orderBy('supplier.name', 'ASC');
    if (query.q) {
      qb.andWhere(
        '(supplier.name ILIKE :q OR supplier.phone ILIKE :q OR supplier.email ILIKE :q)',
        { q: `%${query.q}%` },
      );
    }
    if (query.isActive !== undefined) {
      qb.andWhere('supplier.isActive = :isActive', {
        isActive: query.isActive,
      });
    }
    return qb.getMany();
  }

  async findById(id: number): Promise<SupplierEntity> {
    const supplier = await this.supplierRepository.findOneBy({ id });
    if (!supplier)
      throw new NotFoundException(InventoryError.SUPPLIER_NOT_FOUND);
    return supplier;
  }

  // Trùng tên → AllExceptionsFilter trả 409
  create(data: CreateSupplierDto): Promise<SupplierEntity> {
    return this.supplierRepository.save(this.supplierRepository.create(data));
  }

  async update(id: number, data: UpdateSupplierDto): Promise<SupplierEntity> {
    await this.findById(id);
    await this.supplierRepository.update({ id }, data);
    return this.findById(id);
  }

  // Nhà cung cấp đã có đơn đặt hàng → FK RESTRICT → 400; khi đó dùng isActive=false
  async remove(id: number): Promise<void> {
    await this.findById(id);
    await this.supplierRepository.delete({ id });
  }
}
