import { plainToInstance } from "class-transformer";
import { validate, ValidationError } from "class-validator";
import { describe, expect, it } from "vitest";

import { CreateProductDto } from "./create-product.dto.js";

const validProduct = {
  name: "Nova Pro 14",
  description: "A high-performance laptop for professionals.",
  brand: "NovaTech",
  sku: "NOVA-PRO-14",
  price: "1099.999",
  imageUrl: "https://example.com/product.webp",
  stock: 25,
  categoryId: 1,
};

async function validatePrice(
  overrides: Record<string, unknown>,
): Promise<ValidationError[]> {
  const dto = plainToInstance(CreateProductDto, {
    ...validProduct,
    ...overrides,
  });

  const errors = await validate(dto);
  return errors.filter(
    (error) => error.property === "price" || error.property === "originalPrice",
  );
}

describe("CreateProductDto money validation", () => {
  it("accepts 3-decimal price strings", async () => {
    await expect(
      validatePrice({ price: "1099.999", originalPrice: "1299.999" }),
    ).resolves.toHaveLength(0);
  });

  it("accepts a positive millime value", async () => {
    await expect(validatePrice({ price: "0.001" })).resolves.toHaveLength(0);
  });

  it("keeps originalPrice optional", async () => {
    const errors = await validatePrice({});
    expect(errors).toHaveLength(0);
  });

  it.each(["1099.9999", "1.2345"])(
    "rejects more than 3 decimal places: %s",
    async (price) => {
      await expect(validatePrice({ price })).resolves.not.toHaveLength(0);
    },
  );

  it("rejects more than 9 integer digits", async () => {
    await expect(validatePrice({ price: "1000000000" })).resolves.not.toHaveLength(
      0,
    );
  });

  it.each(["-1", "-0.001", "0", "0.000"])(
    "rejects non-positive value: %s",
    async (price) => {
      await expect(validatePrice({ price })).resolves.not.toHaveLength(0);
    },
  );

  it.each(["1e3", ".5", "1.", "01", ""])(
    "rejects malformed value: %s",
    async (price) => {
      await expect(validatePrice({ price })).resolves.not.toHaveLength(0);
    },
  );

  it("rejects JavaScript number inputs for price", async () => {
    await expect(validatePrice({ price: 1099.999 })).resolves.not.toHaveLength(
      0,
    );
  });

  it("validates originalPrice when supplied", async () => {
    await expect(
      validatePrice({ originalPrice: "1299.9999" }),
    ).resolves.not.toHaveLength(0);
    await expect(
      validatePrice({ originalPrice: "-1" }),
    ).resolves.not.toHaveLength(0);
  });
});
