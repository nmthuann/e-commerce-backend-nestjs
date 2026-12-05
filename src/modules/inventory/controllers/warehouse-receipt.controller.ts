import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { Positions } from 'src/common/decorators/roles.decorator';
import { PageDto } from 'src/common/dto/page.dto';
import { Position } from 'src/common/enums/role.enum';
import {
  CreateWarehouseReceiptDto,
  GetWarehouseReceiptsQueryDto,
  WarehouseReceiptDetailDto,
  WarehouseReceiptSummaryDto,
} from '../dto/warehouse-receipt.dto';
import { WarehouseReceiptService } from '../services/warehouse-receipt.service';

// Phiếu nhập không sửa / không xóa
@ApiTags('Admin - Warehouse Receipts')
@Positions(Position.WAREHOUSE)
@Controller('admin/warehouse-receipts')
export class WarehouseReceiptController {
  constructor(private readonly receiptService: WarehouseReceiptService) {}

  @Get()
  findAll(
    @Query() query: GetWarehouseReceiptsQueryDto,
  ): Promise<PageDto<WarehouseReceiptSummaryDto>> {
    return this.receiptService.findAll(query);
  }

  /** Chi tiết: serial gom theo SKU */
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<WarehouseReceiptDetailDto> {
    return this.receiptService.findDetail(id);
  }

  /** Nhập kho theo serial: nhập 10 máy = 10 serial; đơn tự chuyển PARTIAL / RECEIVED */
  @Post()
  create(
    @CurrentUser('sub') actorId: string,
    @Body() data: CreateWarehouseReceiptDto,
  ): Promise<WarehouseReceiptDetailDto> {
    return this.receiptService.create(data, actorId);
  }
}
