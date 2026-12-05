import { PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  Length,
  Matches,
} from 'class-validator';
import { PHONE_PATTERN } from 'src/modules/users/dto/user.dto';

const toBoolean = ({ value }: { value: unknown }) =>
  value === 'true' ? true : value === 'false' ? false : value;

export class CreateSupplierDto {
  @IsString()
  @Length(1, 255)
  name: string;

  @IsOptional()
  @Matches(PHONE_PATTERN, {
    message: 'phone phải gồm 10 chữ số và bắt đầu bằng 0',
  })
  phone?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  address?: string;

  /** false = ngừng hợp tác */
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateSupplierDto extends PartialType(CreateSupplierDto) {}

export class GetSuppliersQueryDto {
  /** Tìm theo tên, số điện thoại hoặc email */
  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  isActive?: boolean;
}
