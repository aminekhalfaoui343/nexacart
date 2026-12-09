import { NotFoundException } from "@nestjs/common";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Prisma } from "../generated/prisma/client.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { ProductsService } from "./products.service.js";

function product(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    name: "Product",
    slug: "product",
    brand: "Brand",
    price: new Prisma.Decimal("1099.5"),
    originalPrice: new Prisma.Decimal("1299.999"),
    imageUrl: "https://example.com/product.webp",
    stock: 10,
    isActive: true,
    category: { id: 2, name: "Laptops", slug: "laptops" },
    ...overrides,
  };
}

function createMockPrisma() {
  const prisma = {
    product: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      count: vi.fn(),
    },
    $transaction: vi.fn((operations: Promise<unknown>[]) =>
      Promise.all(operations),
    ),
  };

  return {
    service: new ProductsService(
      prisma as unknown as PrismaService,
    ),
    prisma,
  };
}

describe("ProductsService money serialization", () => {
  let mock: ReturnType<typeof createMockPrisma>;

  beforeEach(() => {
    mock = createMockPrisma();
  });

  it("serializes product money fields with exactly 3 decimal places", async () => {
    mock.prisma.product.findMany.mockResolvedValue([product()]);
    mock.prisma.product.count.mockResolvedValue(1);

    const result = await mock.service.findAll({ page: 1, limit: 10 });

    expect(result.data[0]).toMatchObject({
      id: 1,
      price: "1099.500",
      originalPrice: "1299.999",
      stock: 10,
      category: { id: 2, name: "Laptops", slug: "laptops" },
    });
    expect(result.meta).toEqual({
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    });
  });

  it("serializes a single product and preserves a null original price", async () => {
    mock.prisma.product.findFirst.mockResolvedValue(
      product({ originalPrice: null }),
    );

    const result = await mock.service.findOneById(1);

    expect(result.price).toBe("1099.500");
    expect(result.originalPrice).toBeNull();
    expect(typeof result.stock).toBe("number");
  });

  it("serializes a product resolved by slug", async () => {
    mock.prisma.product.findFirst.mockResolvedValue(
      product({ price: new Prisma.Decimal("249") }),
    );

    const result = await mock.service.findOneBySlug("product");

    expect(result.price).toBe("249.000");
  });

  it("still throws when a product is missing", async () => {
    mock.prisma.product.findFirst.mockResolvedValue(null);

    await expect(mock.service.findOneById(99)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
