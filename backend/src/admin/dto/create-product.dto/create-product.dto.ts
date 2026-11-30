
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";
import { Type } from "class-transformer";

export class CreateProductDto {
  @ApiProperty({ example: "Nova Pro 14 Laptop" })
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  name: string;

  @ApiProperty({ example: "High-performance laptop for professionals." })
  @IsString()
  @MinLength(10)
  @MaxLength(5000)
  description: string;

  @ApiProperty({ example: "NovaTech" })
  @IsString()
  @MaxLength(100)
  brand: string;

  @ApiProperty({ example: "NOVA-PRO-14" })
  @IsString()
  @MaxLength(100)
  sku: string;

  @ApiProperty({ example: 1099.99, minimum: 0.01 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  price: number;

  @ApiPropertyOptional({ example: 1299.99 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  originalPrice?: number;

  @ApiPropertyOptional({ example: 4.8, minimum: 0, maximum: 5 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 1 })
  @Min(0)
  @Max(5)
  rating?: number;

  @ApiPropertyOptional({ example: 128, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  reviewsCount?: number;

  @ApiPropertyOptional({ example: "Best seller" })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  badge?: string;

  @ApiProperty({ example: "https://example.com/product.webp" })
  @IsString()
  @IsUrl({ require_protocol: true })
  @MaxLength(2048)
  imageUrl: string;

  @ApiProperty({ example: 25, minimum: 0 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  stock: number;

  @ApiPropertyOptional({ example: true, default: true })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({ example: 1, description: "Existing category ID" })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  categoryId: number;
}
