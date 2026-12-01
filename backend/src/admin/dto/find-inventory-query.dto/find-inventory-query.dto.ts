import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  IsIn,
  IsInt,
  IsOptional,
  Max,
  Min,
} from "class-validator";

export class FindInventoryQueryDto {
  @ApiPropertyOptional({ example: 1, default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({
    example: 10,
    default: 10,
    minimum: 1,
    maximum: 50,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 10;

  @ApiPropertyOptional({
    enum: ["ALL", "LOW_STOCK", "OUT_OF_STOCK", "IN_STOCK"],
    default: "ALL",
  })
  @IsOptional()
  @IsIn(["ALL", "LOW_STOCK", "OUT_OF_STOCK", "IN_STOCK"])
  status: string = "ALL";

  @ApiPropertyOptional({
    example: 5,
    default: 5,
    minimum: 0,
    maximum: 100000,
    description: "Products with stock at or below this threshold are considered low stock.",
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000)
  threshold = 5;
}
