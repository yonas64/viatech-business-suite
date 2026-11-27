import {
  ArrayMaxSize,
  IsArray,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ServiceMaterialDto {
  @IsMongoId()
  productId: string;

  @IsMongoId()
  variantId: string;

  @IsNumber()
  @Min(0)
  quantity: number;
}

export class CreateServiceOrderDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  description: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  serviceCharge: number;

  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => ServiceMaterialDto)
  materials: ServiceMaterialDto[];
}
