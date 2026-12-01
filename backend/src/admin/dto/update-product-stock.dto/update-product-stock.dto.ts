
import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsInt, Min } from "class-validator";

export class UpdateProductStockDto {
  @ApiProperty({
    example: 25,
    minimum: 0,
    description: "The new available stock quantity",
  })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  stock: number;
}
