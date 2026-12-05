import { PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { PageOptionsDto } from 'src/common/dto/page-options.dto';
import { PurchaseOrderStatus } from 'src/constants/enums/purchase-order-status.enum';
import { PublicUserDto } from 'src/modules/users/dto/user.dto';

export class PurchaseOrderItemDto {
  @IsInt()
  skuId: number;

  @IsInt()
  @Min(1)
  @Max(10000)
  quantity: number;

  /** Giá nhập 1 máy */
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  unitCost: number;
}

export class CreatePurchaseOrderDto {
  @IsInt()
  supplierId: number;

  @IsOptional()
  @IsString()
  note?: string;

  /** Mỗi SKU xuất hiện 1 lần */
  @ValidateNested({ each: true })
  @Type(() => PurchaseOrderItemDto)
  @ArrayMinSize(1)
  items: PurchaseOrderItemDto[];
}

/** Chỉ khi đơn còn DRAFT; gửi items = thay toàn bộ danh sách SKU */
export class UpdatePurchaseOrderDto extends PartialType(
  CreatePurchaseOrderDto,
) {}

export class GetPurchaseOrdersQueryDto extends PageOptionsDto {
  /** Tìm theo mã đơn */
  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @IsEnum(PurchaseOrderStatus)
  status?: PurchaseOrderStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  supplierId?: number;
}

export class RefDto {
  id: number;
  name: string;
}

export class CodeRefDto {
  id: number;
  code: string;
}

export class SkuRefDto {
  id: number;
  skuCode: string;
  name: string;
}

export class PurchaseOrderLineDto {
  sku: SkuRefDto;
  quantity: number;
  unitCost: number;
  lineTotal: number;
  /** Số serial đã nhập kho cho SKU này */
  receivedQuantity: number;
}

export class PurchaseOrderSummaryDto {
  id: number;
  code: string;
  status: PurchaseOrderStatus;
  supplier: RefDto;
  note?: string;
  orderedAt?: Date | null;
  createdAt: Date;
  createdBy: PublicUserDto | null;
  totalQuantity: number;
  receivedQuantity: number;
  totalAmount: number;
}

export class PurchaseOrderReceiptRefDto extends CodeRefDto {
  receivedAt: Date;
  serialCount: number;
}

export class PurchaseOrderDetailDto extends PurchaseOrderSummaryDto {
  items: PurchaseOrderLineDto[];
  receipts: PurchaseOrderReceiptRefDto[];
}
