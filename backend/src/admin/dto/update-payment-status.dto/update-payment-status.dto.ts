
import { ApiProperty } from "@nestjs/swagger";
import { IsEnum, IsIn } from "class-validator";
import { PaymentStatus } from "../../../generated/prisma/client.js";

export class UpdatePaymentStatusDto {
  @ApiProperty({
    enum: [
      PaymentStatus.PENDING,
      PaymentStatus.PAID,
      PaymentStatus.FAILED,
    ],
    example: PaymentStatus.PAID,
    description: "REFUNDED is excluded until payment-provider refund processing is implemented.",
  })
  @IsEnum(PaymentStatus)
  @IsIn([
    PaymentStatus.PENDING,
    PaymentStatus.PAID,
    PaymentStatus.FAILED,
  ])
  status: PaymentStatus;
}
