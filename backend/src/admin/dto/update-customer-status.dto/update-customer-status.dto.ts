import { ApiProperty } from "@nestjs/swagger";
import { IsBoolean } from "class-validator";

export class UpdateCustomerStatusDto {
  @ApiProperty({
    example: false,
    description: "Set the customer account as active or inactive",
  })
  @IsBoolean()
  isActive: boolean;
}
