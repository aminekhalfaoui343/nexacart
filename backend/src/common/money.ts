import { Prisma } from "../generated/prisma/client.js";

export const MONEY_SCALE = 3;
export const MONEY_ROUNDING = Prisma.Decimal.ROUND_HALF_UP;
export const MONEY_MAX = new Prisma.Decimal("999999999.999");

const MONEY_PATTERN = /^(?:0|[1-9]\d{0,8})(?:\.\d{1,3})?$/;

export function isMoneyString(value: unknown): value is string {
  return typeof value === "string" && MONEY_PATTERN.test(value);
}

export function isPositiveMoneyString(value: unknown): value is string {
  return isMoneyString(value) && new Prisma.Decimal(value).gt(0);
}

export function toMoney(value: string): Prisma.Decimal {
  if (typeof value !== "string") {
    throw new TypeError("Money values must be decimal strings");
  }

  if (!isMoneyString(value)) {
    throw new RangeError(
      "Money values must be non-negative decimal strings with up to 3 decimal places and at most 9 integer digits",
    );
  }

  return new Prisma.Decimal(value);
}

export function roundMoney(value: Prisma.Decimal): Prisma.Decimal {
  return value.toDecimalPlaces(MONEY_SCALE, MONEY_ROUNDING);
}

export function multiplyMoney(
  unitPrice: Prisma.Decimal,
  quantity: number,
): Prisma.Decimal {
  if (!Number.isSafeInteger(quantity) || quantity < 0) {
    throw new RangeError("Quantity must be a non-negative safe integer");
  }

  return roundMoney(unitPrice.mul(quantity));
}

export function sumMoney(values: readonly Prisma.Decimal[]): Prisma.Decimal {
  const total = values.reduce(
    (sum, value) => sum.plus(value),
    new Prisma.Decimal(0),
  );

  return roundMoney(total);
}

export function moneyToString(value: Prisma.Decimal): string {
  return roundMoney(value).toFixed(MONEY_SCALE);
}

export function moneyToStringOrNull(
  value: Prisma.Decimal | null | undefined,
): string | null {
  return value === null || value === undefined
    ? null
    : moneyToString(value);
}

export function isMoneyWithinCapacity(value: Prisma.Decimal): boolean {
  return value.gte(0) && value.lte(MONEY_MAX);
}
