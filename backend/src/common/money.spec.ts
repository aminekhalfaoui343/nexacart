import { describe, expect, it } from "vitest";

import { Prisma } from "../generated/prisma/client.js";
import {
  isMoneyString,
  isMoneyWithinCapacity,
  isPositiveMoneyString,
  MONEY_MAX,
  moneyToString,
  moneyToStringOrNull,
  multiplyMoney,
  roundMoney,
  sumMoney,
  toMoney,
} from "./money.js";

describe("money utility", () => {
  describe("isMoneyString", () => {
    it.each(["0", "0.001", "1099.999", "999999999.999"])(
      "accepts %s",
      (value) => {
        expect(isMoneyString(value)).toBe(true);
      },
    );

    it.each([
      "1.0000",
      "1000000000",
      "-1",
      "-0.001",
      "1e3",
      "",
      ".5",
      "1.",
      "01",
      "1.2345",
      " 1.000",
      "1.000 ",
      "abc",
    ])("rejects %s", (value) => {
      expect(isMoneyString(value)).toBe(false);
    });

    it("rejects non-string values", () => {
      expect(isMoneyString(1.5)).toBe(false);
      expect(isMoneyString(null)).toBe(false);
      expect(isMoneyString(undefined)).toBe(false);
    });
  });

  describe("isPositiveMoneyString", () => {
    it("accepts positive values", () => {
      expect(isPositiveMoneyString("0.001")).toBe(true);
      expect(isPositiveMoneyString("1099.999")).toBe(true);
    });

    it("rejects zero and invalid values", () => {
      expect(isPositiveMoneyString("0")).toBe(false);
      expect(isPositiveMoneyString("0.000")).toBe(false);
      expect(isPositiveMoneyString("-1")).toBe(false);
      expect(isPositiveMoneyString("1.0000")).toBe(false);
      expect(isPositiveMoneyString(1.5)).toBe(false);
    });
  });

  describe("toMoney", () => {
    it("converts valid decimal strings exactly", () => {
      expect(toMoney("1099.999").toString()).toBe("1099.999");
      expect(toMoney("0").toString()).toBe("0");
    });

    it("rejects JavaScript numbers", () => {
      expect(() => toMoney(1099.999 as unknown as string)).toThrow(TypeError);
    });

    it("rejects values with more than 3 decimals", () => {
      expect(() => toMoney("1.0005")).toThrow(RangeError);
    });

    it("rejects values with more than 9 integer digits", () => {
      expect(() => toMoney("1000000000")).toThrow(RangeError);
    });
  });

  describe("roundMoney", () => {
    it("rounds half-up to 3 decimal places", () => {
      expect(moneyToString(roundMoney(new Prisma.Decimal("1.0005")))).toBe(
        "1.001",
      );
    });

    it("rounds down values below the half", () => {
      expect(moneyToString(roundMoney(new Prisma.Decimal("1.0004")))).toBe(
        "1.000",
      );
    });

    it("carries across integer boundaries", () => {
      expect(moneyToString(roundMoney(new Prisma.Decimal("2.9995")))).toBe(
        "3.000",
      );
    });
  });

  describe("multiplyMoney", () => {
    it("multiplies and rounds to 3 decimals", () => {
      expect(moneyToString(multiplyMoney(toMoney("1099.999"), 2))).toBe(
        "2199.998",
      );
      expect(moneyToString(multiplyMoney(toMoney("0.001"), 3))).toBe("0.003");
    });

    it("rejects non-integer or negative quantities", () => {
      expect(() => multiplyMoney(toMoney("1"), 1.5)).toThrow(RangeError);
      expect(() => multiplyMoney(toMoney("1"), -1)).toThrow(RangeError);
    });
  });

  describe("sumMoney", () => {
    it("sums without floating-point drift", () => {
      const values = Array.from({ length: 10 }, () => toMoney("0.1"));
      expect(moneyToString(sumMoney(values))).toBe("1.000");
    });

    it("returns zero for an empty list", () => {
      expect(moneyToString(sumMoney([]))).toBe("0.000");
    });

    it("sums thousandths exactly", () => {
      expect(moneyToString(sumMoney([toMoney("0.001"), toMoney("0.002")]))).toBe(
        "0.003",
      );
    });
  });

  describe("moneyToString", () => {
    it("serializes with exactly 3 decimal places", () => {
      expect(moneyToString(toMoney("1"))).toBe("1.000");
      expect(moneyToString(toMoney("0.001"))).toBe("0.001");
      expect(moneyToString(new Prisma.Decimal("2.5"))).toBe("2.500");
    });
  });

  describe("moneyToStringOrNull", () => {
    it("serializes present values with exactly 3 decimal places", () => {
      expect(moneyToStringOrNull(new Prisma.Decimal("2.5"))).toBe("2.500");
      expect(moneyToStringOrNull(toMoney("999999999.999"))).toBe(
        "999999999.999",
      );
    });

    it("preserves null and undefined as null", () => {
      expect(moneyToStringOrNull(null)).toBeNull();
      expect(moneyToStringOrNull(undefined)).toBeNull();
    });
  });

  describe("isMoneyWithinCapacity", () => {
    it("accepts values within the Decimal(12,3) range", () => {
      expect(isMoneyWithinCapacity(toMoney("0"))).toBe(true);
      expect(isMoneyWithinCapacity(toMoney("999999999.999"))).toBe(true);
      expect(isMoneyWithinCapacity(MONEY_MAX)).toBe(true);
    });

    it("rejects values beyond the Decimal(12,3) range", () => {
      expect(
        isMoneyWithinCapacity(new Prisma.Decimal("1000000000")),
      ).toBe(false);
      expect(
        isMoneyWithinCapacity(new Prisma.Decimal("999999999.9995")),
      ).toBe(false);
      expect(
        isMoneyWithinCapacity(new Prisma.Decimal("-0.001")),
      ).toBe(false);
    });
  });
});
