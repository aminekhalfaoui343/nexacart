import { beforeEach, describe, expect, it, vi } from "vitest";

import { Prisma } from "../generated/prisma/client.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { AdminService } from "./admin.service.js";

function product(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    name: "Product",
    slug: "product",
    price: new Prisma.Decimal("1099.5"),
    originalPrice: new Prisma.Decimal("1299.999"),
    stock: 10,
    isActive: true,
    category: { id: 2, name: "Laptops", slug: "laptops" },
    ...overrides,
  };
}

function orderItem(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    orderId: 5,
    productId: 1,
    productName: "Product",
    unitPrice: new Prisma.Decimal("1099.5"),
    quantity: 2,
    lineTotal: new Prisma.Decimal("2199"),
    ...overrides,
  };
}

function order(overrides: Record<string, unknown> = {}) {
  return {
    id: 5,
    orderNumber: "NC-5",
    status: "PENDING",
    paymentStatus: "PENDING",
    subtotal: new Prisma.Decimal("2199"),
    shippingCost: new Prisma.Decimal("0"),
    discount: new Prisma.Decimal("0"),
    total: new Prisma.Decimal("2199"),
    user: {
      id: 2,
      firstName: "Ada",
      lastName: "Lovelace",
      email: "ada@example.com",
      phone: "+21612345678",
    },
    items: [orderItem()],
    ...overrides,
  };
}

function createMockPrisma() {
  const prisma = {
    product: {
      findMany: vi.fn(),
    },
    order: {
      findUnique: vi.fn(),
    },
  };

  return {
    service: new AdminService(
      prisma as unknown as PrismaService,
    ),
    prisma,
  };
}

describe("AdminService money serialization", () => {
  let mock: ReturnType<typeof createMockPrisma>;

  beforeEach(() => {
    mock = createMockPrisma();
  });

  it("serializes admin product money fields with exactly 3 decimals", async () => {
    mock.prisma.product.findMany.mockResolvedValue([product()]);

    const products = await mock.service.findAllProducts();

    expect(products[0]).toMatchObject({
      id: 1,
      price: "1099.500",
      originalPrice: "1299.999",
      stock: 10,
      category: { id: 2, name: "Laptops", slug: "laptops" },
    });
  });

  it("serializes order and item money while preserving relationships", async () => {
    mock.prisma.order.findUnique.mockResolvedValue(order());

    const result = await mock.service.findOrderById(5);

    expect(result).toMatchObject({
      id: 5,
      orderNumber: "NC-5",
      status: "PENDING",
      paymentStatus: "PENDING",
      subtotal: "2199.000",
      shippingCost: "0.000",
      discount: "0.000",
      total: "2199.000",
      user: { id: 2, email: "ada@example.com" },
    });
    expect(result.items[0]).toMatchObject({
      id: 1,
      quantity: 2,
      unitPrice: "1099.500",
      lineTotal: "2199.000",
    });
    expect(typeof result.items[0].quantity).toBe("number");
  });
});
