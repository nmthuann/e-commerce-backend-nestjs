import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Positions } from 'src/common/decorators/roles.decorator';
import { PageDto } from 'src/common/dto/page.dto';
import { Position } from 'src/common/enums/role.enum';
import {
  GetInventoryQueryDto,
  GetSerialsQueryDto,
  InventoryItemDto,
  SerialDto,
} from '../dto/product-serial.dto';
import { ProductSerialService } from '../services/product-serial.service';

// Kho và bán hàng đều cần tra serial / tồn kho (bán tại quầy, bảo hành)
@ApiTags('Admin - Serials & Inventory')
@Positions(Position.WAREHOUSE, Position.SALES)
@Controller('admin')
export class ProductSerialController {
  constructor(private readonly serialService: ProductSerialService) {}

  @Get('serials')
  findAll(@Query() query: GetSerialsQueryDto): Promise<PageDto<SerialDto>> {
    return this.serialService.findAll(query);
  }

  /** Tra cứu 1 máy theo số serial / IMEI */
  @Get('serials/:serialNumber')
  findOne(@Param('serialNumber') serialNumber: string): Promise<SerialDto> {
    return this.serialService.findBySerialNumber(serialNumber);
  }

  /** Tồn kho theo SKU: số máy AVAILABLE / RESERVED / SOLD / RETURNED; SKU sắp hết lên đầu */
  @Get('inventory')
  getInventory(
    @Query() query: GetInventoryQueryDto,
  ): Promise<PageDto<InventoryItemDto>> {
    return this.serialService.getInventory(query);
  }
}
