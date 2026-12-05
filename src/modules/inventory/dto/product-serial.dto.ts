import { Transform, Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { PageOptionsDto } from 'src/common/dto/page-options.dto';
import { SerialStatus } from 'src/constants/enums/serial-status.enum';
import { CodeRefDto, RefDto, SkuRefDto } from './purchase-order.dto';
import { normalizeSerial } from './warehouse-receipt.dto';

export class GetSerialsQueryDto extends PageOptionsDto {
  /** Tìm theo 1 phần số serial */
  @IsOptional()
  @IsString()
  @Transform(({ value }) =>
    typeof value === 'string' ? normalizeSerial(value) : value,
  )
  q?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  skuId?: number;

  @IsOptional()
  @IsEnum(SerialStatus)
  status?: SerialStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  receiptId?: number;
}

export class SerialDto {
  id: string;
  serialNumber: string;
  status: SerialStatus;
  unitCost: number;
  sku: SkuRefDto;
  product: RefDto;
  receipt: CodeRefDto & { receivedAt: Date };
  purchaseOrder: CodeRefDto;
  supplier: RefDto;
  createdAt: Date;
  updatedAt: Date;
}

export class GetInventoryQueryDto extends PageOptionsDto {
  /** Tìm theo mã SKU, tên SKU hoặc tên sản phẩm */
  @IsOptional()
  @IsString()
  q?: string;

  /** Chỉ SKU sắp hết: số máy AVAILABLE <= giá trị này */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxAvailable?: number;
}

export class InventoryItemDto {
  sku: SkuRefDto & { isActive: boolean };
  product: RefDto;
  available: number;
  reserved: number;
  sold: number;
  returned: number;
  total: number;
}
