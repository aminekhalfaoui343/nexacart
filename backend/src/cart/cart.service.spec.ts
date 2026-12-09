import { beforeEach, describe, expect, it, vi } from "vitest";

import { Prisma } from "../generated/prisma/client.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { CartService } from "./cart.service.js";

function product(price: string, overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    name: "Product",
    slug: "product",
    brand: "Brand",
    price: new Prisma.Decimal(price),
    originalPrice: null,
    imageUrl: "https://example.com/product.webp",
    stock: 100,
    isActive: true,
    ...overrides,
  };
}

function cartItem(
  id: number,
  productId: number,
  price: string,
  quantity: number,
) {
  return {
    id,
    productId,
    quantity,
    product: product(price, { id: productId }),
  };
}

function createMockPrisma() {
  const prisma = {
    cart: {
      upsert: vi.fn(),
      findUnique: vi.fn(),
    },
    cartItem: {
      deleteMany: vi.fn(),
    },
  };

  return {
    service: new CartService(prisma as unknown as PrismaService),
    prisma,
  };
}

function cartWith(items: ReturnType<typeof cartItem>[]) {
  return {
    id: 7,
    userId: 1,
    items,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-02T00:00:00.000Z"),
  };
}

describe("CartService money handling", () => {
  let mock: ReturnType<typeof createMockPrisma>;

  beforeEach(() => {
    mock = createMockPrisma();
  });

  it("calculates a 3-decimal subtotal", async () => {
    mock.prisma.cart.upsert.mockResolvedValue(
      cartWith([cartItem(1, 10, "1099.999", 2)]),
    );

    const cart = await mock.service.getCart(1);

    expect(cart.items[0].subtotal).toBe("2199.998");
    expect(cart.totalPrice).toBe("2199.998");
    expect(cart.totalItems).toBe(2);
  });

  it("sums multiple items without floating-point drift", async () => {
    mock.prisma.cart.upsert.mockResolvedValue(
      cartWith([
        cartItem(1, 10, "0.001", 3),
        cartItem(2, 11, "0.002", 1),
        cartItem(3, 12, "0.003", 1),
      ]),
    );

    const cart = await mock.service.getCart(1);

    expect(cart.items.map((item) => item.subtotal)).toEqual([
      "0.003",
      "0.002",
      "0.003",
    ]);
    expect(cart.totalPrice).toBe("0.008");
    expect(cart.totalItems).toBe(5);
  });

  it("serializes empty cart totals as 0.000", async () => {
    mock.prisma.cart.upsert.mockResolvedValue(cartWith([]));

    const cart = await mock.service.getCart(1);

    expect(cart.items).toEqual([]);
    expect(cart.totalItems).toBe(0);
    expect(cart.totalPrice).toBe("0.000");
  });

  it("preserves the cart response structure and product fields", async () => {
    const item = cartItem(5, 20, "10.500", 2);
    mock.prisma.cart.upsert.mockResolvedValue(cartWith([item]));

    const cart = await mock.service.getCart(1);

    expect(cart).toMatchObject({
      id: 7,
      userId: 1,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-02T00:00:00.000Z"),
    });
    expect(cart.items[0]).toMatchObject({
      id: 5,
      productId: 20,
      quantity: 2,
      product: item.product,
      subtotal: "21.000",
    });
  });

  it("returns a 0.000 total for an already-empty cart without deleting items", async () => {
    mock.prisma.cart.findUnique.mockResolvedValue(null);

    const result = await mock.service.clearCart(1);

    expect(result).toEqual({
      message: "Cart is already empty",
      items: [],
      totalItems: 0,
      totalPrice: "0.000",
    });
    expect(mock.prisma.cartItem.deleteMany).not.toHaveBeenCalled();
  });

  it("clears an existing cart and returns zeroed totals", async () => {
    mock.prisma.cart.findUnique.mockResolvedValue({ id: 7, userId: 1 });
    mock.prisma.cartItem.deleteMany.mockResolvedValue({ count: 2 });
    mock.prisma.cart.upsert.mockResolvedValue(cartWith([]));

    const result = await mock.service.clearCart(1);

    expect(mock.prisma.cartItem.deleteMany).toHaveBeenCalledWith({
      where: { cartId: 7 },
    });
    expect(result.totalPrice).toBe("0.000");
    expect(result.totalItems).toBe(0);
    expect(result.items).toEqual([]);
  });
});
