import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { PageOptionsDto } from 'src/common/dto/page-options.dto';
import { SerialStatus } from 'src/constants/enums/serial-status.enum';
import { PublicUserDto } from 'src/modules/users/dto/user.dto';
import { CodeRefDto, RefDto, SkuRefDto } from './purchase-order.dto';

// Serial / IMEI: chữ, số, - _ . (chuẩn hóa chữ in hoa)
export const SERIAL_PATTERN = /^[A-Z0-9][A-Z0-9._-]{2,99}$/;

export const normalizeSerial = (value: string) => value.trim().toUpperCase();

export class ReceiptItemDto {
  @IsInt()
  skuId: number;

  /** Danh sách serial của SKU trong lần nhập này; nhập 10 máy = 10 serial */
  @Transform(({ value }) =>
    Array.isArray(value)
      ? value.map((v) => (typeof v === 'string' ? normalizeSerial(v) : v))
      : value,
  )
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(1000)
  @IsString({ each: true })
  @Matches(SERIAL_PATTERN, {
    each: true,
    message: 'serial gồm 3–100 ký tự A-Z, 0-9, ".", "_" hoặc "-"',
  })
  serials: string[];
}

export class CreateWarehouseReceiptDto {
  @IsInt()
  purchaseOrderId: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;

  /** Mỗi SKU xuất hiện 1 lần, phải có trong đơn đặt hàng */
  @ValidateNested({ each: true })
  @Type(() => ReceiptItemDto)
  @ArrayMinSize(1)
  items: ReceiptItemDto[];
}

export class GetWarehouseReceiptsQueryDto extends PageOptionsDto {
  /** Tìm theo mã phiếu */
  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  purchaseOrderId?: number;
}

export class WarehouseReceiptSummaryDto {
  id: number;
  code: string;
  purchaseOrder: CodeRefDto;
  supplier: RefDto;
  receivedBy: PublicUserDto | null;
  receivedAt: Date;
  note?: string;
  serialCount: number;
}

export class ReceiptSerialDto {
  id: string;
  serialNumber: string;
  status: SerialStatus;
}

export class WarehouseReceiptLineDto {
  sku: SkuRefDto;
  unitCost: number;
  quantity: number;
  serials: ReceiptSerialDto[];
}

export class WarehouseReceiptDetailDto extends WarehouseReceiptSummaryDto {
  items: WarehouseReceiptLineDto[];
}
