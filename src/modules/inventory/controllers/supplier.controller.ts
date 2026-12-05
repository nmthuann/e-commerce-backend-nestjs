import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Positions } from 'src/common/decorators/roles.decorator';
import { Position } from 'src/common/enums/role.enum';
import {
  CreateSupplierDto,
  GetSuppliersQueryDto,
  UpdateSupplierDto,
} from '../dto/supplier.dto';
import { SupplierEntity } from '../entities/supplier.entity';
import { SupplierService } from '../services/supplier.service';

@ApiTags('Admin - Suppliers')
@Positions(Position.WAREHOUSE)
@Controller('admin/suppliers')
export class SupplierController {
  constructor(private readonly supplierService: SupplierService) {}

  @Get()
  findAll(@Query() query: GetSuppliersQueryDto): Promise<SupplierEntity[]> {
    return this.supplierService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<SupplierEntity> {
    return this.supplierService.findById(id);
  }

  @Post()
  create(@Body() data: CreateSupplierDto): Promise<SupplierEntity> {
    return this.supplierService.create(data);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateSupplierDto,
  ): Promise<SupplierEntity> {
    return this.supplierService.update(id, data);
  }

  /** Chỉ xóa được khi chưa có đơn đặt hàng; ngược lại dùng isActive=false */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.supplierService.remove(id);
  }
}
