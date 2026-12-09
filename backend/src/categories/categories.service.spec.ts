import { beforeEach, describe, expect, it, vi } from "vitest";

import { Prisma } from "../generated/prisma/client.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { CategoriesService } from "./categories.service.js";

function product(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    name: "Product",
    slug: "product",
    price: new Prisma.Decimal("1099.5"),
    originalPrice: new Prisma.Decimal("1299.999"),
    stock: 10,
    isActive: true,
    ...overrides,
  };
}

function createMockPrisma() {
  const prisma = {
    category: {
      findUnique: vi.fn(),
    },
  };

  return {
    service: new CategoriesService(
      prisma as unknown as PrismaService,
    ),
    prisma,
  };
}

describe("CategoriesService money serialization", () => {
  let mock: ReturnType<typeof createMockPrisma>;

  beforeEach(() => {
    mock = createMockPrisma();
  });

  it("serializes nested product money fields with exactly 3 decimals", async () => {
    mock.prisma.category.findUnique.mockResolvedValue({
      id: 2,
      name: "Laptops",
      slug: "laptops",
      products: [product()],
    });

    const category = await mock.service.findOneBySlug("laptops");

    expect(category.products[0]).toMatchObject({
      id: 1,
      price: "1099.500",
      originalPrice: "1299.999",
      stock: 10,
    });
    expect(typeof category.products[0].stock).toBe("number");
  });

  it("preserves a null nested original price", async () => {
    mock.prisma.category.findUnique.mockResolvedValue({
      id: 2,
      name: "Laptops",
      slug: "laptops",
      products: [product({ originalPrice: null })],
    });

    const category = await mock.service.findOneBySlug("laptops");

    expect(category.products[0].originalPrice).toBeNull();
  });
});
