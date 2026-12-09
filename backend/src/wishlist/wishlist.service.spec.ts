import { beforeEach, describe, expect, it, vi } from "vitest";

import { Prisma } from "../generated/prisma/client.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { WishlistService } from "./wishlist.service.js";

function product(overrides: Record<string, unknown> = {}) {
  return {
    id: 10,
    name: "Product",
    slug: "product",
    brand: "Brand",
    price: new Prisma.Decimal("1099.5"),
    originalPrice: new Prisma.Decimal("1299.999"),
    imageUrl: "https://example.com/product.webp",
    stock: 10,
    isActive: true,
    ...overrides,
  };
}

function wishlistItem(
  id: number,
  productId: number,
  productOverrides: Record<string, unknown> = {},
) {
  return {
    id,
    wishlistId: 7,
    productId,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    product: product({ id: productId, ...productOverrides }),
  };
}

function createMockPrisma() {
  const prisma = {
    wishlist: {
      upsert: vi.fn(),
      findUnique: vi.fn(),
    },
    wishlistItem: {
      deleteMany: vi.fn(),
    },
  };

  return {
    service: new WishlistService(
      prisma as unknown as PrismaService,
    ),
    prisma,
  };
}

function wishlistWith(items: ReturnType<typeof wishlistItem>[]) {
  return {
    id: 7,
    userId: 1,
    items,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-02T00:00:00.000Z"),
  };
}

describe("WishlistService money serialization", () => {
  let mock: ReturnType<typeof createMockPrisma>;

  beforeEach(() => {
    mock = createMockPrisma();
  });

  it("serializes nested product money fields with exactly 3 decimals", async () => {
    mock.prisma.wishlist.upsert.mockResolvedValue(
      wishlistWith([wishlistItem(1, 10)]),
    );

    const wishlist = await mock.service.getWishlist(1);

    expect(wishlist.totalItems).toBe(1);
    expect(wishlist.items[0]).toMatchObject({
      id: 1,
      wishlistId: 7,
      productId: 10,
      product: {
        id: 10,
        price: "1099.500",
        originalPrice: "1299.999",
        stock: 10,
      },
    });
  });

  it("preserves a null nested original price", async () => {
    mock.prisma.wishlist.upsert.mockResolvedValue(
      wishlistWith([
        wishlistItem(1, 10, { originalPrice: null }),
      ]),
    );

    const wishlist = await mock.service.getWishlist(1);

    expect(wishlist.items[0].product.price).toBe("1099.500");
    expect(wishlist.items[0].product.originalPrice).toBeNull();
  });
});
