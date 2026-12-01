import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsIn, IsInt, IsOptional } from "class-validator";

export class FindSalesQueryDto {
  @ApiPropertyOptional({
    example: 7,
    enum: [7, 30, 90],
    default: 7,
    description: "Number of days to include in the sales report",
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsIn([7, 30, 90])
  days = 7;
}