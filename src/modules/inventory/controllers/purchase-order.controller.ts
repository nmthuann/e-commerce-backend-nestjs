import {
  Body,
  Controller,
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
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { Positions } from 'src/common/decorators/roles.decorator';
import { PageDto } from 'src/common/dto/page.dto';
import { Position } from 'src/common/enums/role.enum';
import {
  CreatePurchaseOrderDto,
  GetPurchaseOrdersQueryDto,
  PurchaseOrderDetailDto,
  PurchaseOrderSummaryDto,
  UpdatePurchaseOrderDto,
} from '../dto/purchase-order.dto';
import { PurchaseOrderService } from '../services/purchase-order.service';

@ApiTags('Admin - Purchase Orders')
@Positions(Position.WAREHOUSE)
@Controller('admin/purchase-orders')
export class PurchaseOrderController {
  constructor(private readonly purchaseOrderService: PurchaseOrderService) {}

  @Get()
  findAll(
    @Query() query: GetPurchaseOrdersQueryDto,
  ): Promise<PageDto<PurchaseOrderSummaryDto>> {
    return this.purchaseOrderService.findAll(query);
  }

  /** Chi tiết: từng SKU kèm số đã nhập, danh sách phiếu nhập */
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<PurchaseOrderDetailDto> {
    return this.purchaseOrderService.findDetail(id);
  }

  /** Tạo đơn ở trạng thái DRAFT */
  @Post()
  create(
    @CurrentUser('sub') actorId: string,
    @Body() data: CreatePurchaseOrderDto,
  ): Promise<PurchaseOrderDetailDto> {
    return this.purchaseOrderService.create(data, actorId);
  }

  /** Chỉ khi đơn còn DRAFT */
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdatePurchaseOrderDto,
  ): Promise<PurchaseOrderDetailDto> {
    return this.purchaseOrderService.update(id, data);
  }

  /** DRAFT → ORDERED */
  @Post(':id/confirm')
  @HttpCode(HttpStatus.OK)
  confirm(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<PurchaseOrderDetailDto> {
    return this.purchaseOrderService.confirm(id);
  }

  /** DRAFT / ORDERED → CANCELLED */
  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  cancel(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<PurchaseOrderDetailDto> {
    return this.purchaseOrderService.cancel(id);
  }
}
