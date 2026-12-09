import { BadRequestException } from "@nestjs/common";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Prisma } from "../generated/prisma/client.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateOrderDto } from "./dto/create-order.dto/create-order.dto.js";
import { OrdersService } from "./orders.service.js";

const dto: CreateOrderDto = {
  customerEmail: "customer@example.com",
  customerPhone: "+21612345678",
  shippingAddress: "15 Avenue Habib Bourguiba",
  shippingCity: "Tunis",
  shippingCountry: "Tunisia",
};

function product(
  overrides: Partial<{
    id: number;
    name: string;
    sku: string;
    imageUrl: string;
    price: Prisma.Decimal;
    isActive: boolean;
    stock: number;
  }> = {},
) {
  return {
    id: 1,
    name: "Product",
    sku: "SKU-1",
    imageUrl: "https://example.com/product.webp",
    price: new Prisma.Decimal("1.000"),
    isActive: true,
    stock: 100,
    ...overrides,
  };
}

function cartItem(
  productOverrides: Parameters<typeof product>[0] = {},
  quantity: number,
  productId = productOverrides.id ?? 1,
) {
  return {
    productId,
    quantity,
    product: product({ id: productId, ...productOverrides }),
  };
}

function createMockPrisma() {
  const tx = {
    cart: { findUnique: vi.fn() },
    product: { updateMany: vi.fn() },
    order: { create: vi.fn() },
    cartItem: { deleteMany: vi.fn() },
  };

  const prisma = {
    $transaction: vi.fn((callback: (client: typeof tx) => unknown) =>
      callback(tx),
    ),
  };

  const service = new OrdersService(
    prisma as unknown as PrismaService,
  );

  return { service, prisma, tx };
}

function setupCart(
  tx: ReturnType<typeof createMockPrisma>["tx"],
  items: ReturnType<typeof cartItem>[],
) {
  tx.cart.findUnique.mockResolvedValue({
    id: 7,
    userId: 1,
    items,
  });
  tx.product.updateMany.mockResolvedValue({ count: 1 });
  tx.order.create.mockImplementation(
    async ({ data }: { data: unknown }) => ({ id: 1, ...(data as object) }),
  );
  tx.cartItem.deleteMany.mockResolvedValue({ count: items.length });
}

describe("OrdersService.createOrder money handling", () => {
  let mock: ReturnType<typeof createMockPrisma>;

  beforeEach(() => {
    mock = createMockPrisma();
  });

  it("preserves 3-decimal unit price and computes line total", async () => {
    setupCart(mock.tx, [
      cartItem({ price: new Prisma.Decimal("1099.999") }, 2),
    ]);

    await mock.service.createOrder(1, dto);

    const data = mock.tx.order.create.mock.calls[0][0].data;

    expect(data.subtotal).toBe("2199.998");
    expect(data.shippingCost).toBe("0.000");
    expect(data.discount).toBe("0.000");
    expect(data.total).toBe("2199.998");
    expect(data.items.create).toEqual([
      expect.objectContaining({
        unitPrice: "1099.999",
        quantity: 2,
        lineTotal: "2199.998",
      }),
    ]);
  });

  it("sums multiple line totals without floating-point drift", async () => {
    setupCart(mock.tx, [
      cartItem({ id: 1, price: new Prisma.Decimal("0.001") }, 3),
      cartItem({ id: 2, price: new Prisma.Decimal("0.002") }, 1),
      cartItem({ id: 3, price: new Prisma.Decimal("0.003") }, 1),
    ]);

    await mock.service.createOrder(1, dto);

    const data = mock.tx.order.create.mock.calls[0][0].data;

    expect(data.items.create).toEqual([
      expect.objectContaining({ unitPrice: "0.001", lineTotal: "0.003" }),
      expect.objectContaining({ unitPrice: "0.002", lineTotal: "0.002" }),
      expect.objectContaining({ unitPrice: "0.003", lineTotal: "0.003" }),
    ]);
    expect(data.subtotal).toBe("0.008");
    expect(data.total).toBe("0.008");
  });

  it("keeps millime precision at larger quantities", async () => {
    setupCart(mock.tx, [
      cartItem({ price: new Prisma.Decimal("0.001") }, 1000),
    ]);

    await mock.service.createOrder(1, dto);

    const data = mock.tx.order.create.mock.calls[0][0].data;

    expect(data.items.create[0].lineTotal).toBe("1.000");
    expect(data.subtotal).toBe("1.000");
    expect(data.total).toBe("1.000");
  });

  it("keeps conditional stock reservation and cart clearing", async () => {
    setupCart(mock.tx, [
      cartItem({ id: 4, price: new Prisma.Decimal("10.500") }, 2, 4),
    ]);

    await mock.service.createOrder(1, dto);

    expect(mock.tx.product.updateMany).toHaveBeenCalledWith({
      where: { id: 4, isActive: true, stock: { gte: 2 } },
      data: { stock: { decrement: 2 } },
    });
    expect(mock.tx.cartItem.deleteMany).toHaveBeenCalledWith({
      where: { cartId: 7 },
    });
  });

  it("does not create an order or clear the cart when stock reservation fails", async () => {
    setupCart(mock.tx, [
      cartItem({ price: new Prisma.Decimal("10.500") }, 2),
    ]);
    mock.tx.product.updateMany.mockResolvedValue({ count: 0 });

    await expect(mock.service.createOrder(1, dto)).rejects.toBeInstanceOf(
      BadRequestException,
    );

    expect(mock.tx.order.create).not.toHaveBeenCalled();
    expect(mock.tx.cartItem.deleteMany).not.toHaveBeenCalled();
  });

  it("accepts an order total at the maximum Decimal(12,3) value", async () => {
    setupCart(mock.tx, [
      cartItem({ price: new Prisma.Decimal("999999999.999") }, 1),
    ]);

    await mock.service.createOrder(1, dto);

    const data = mock.tx.order.create.mock.calls[0][0].data;

    expect(data.subtotal).toBe("999999999.999");
    expect(data.total).toBe("999999999.999");
    expect(data.items.create[0].lineTotal).toBe("999999999.999");
  });

  it("rejects a line total that exceeds the maximum amount before persistence", async () => {
    setupCart(mock.tx, [
      cartItem({ price: new Prisma.Decimal("999999999.999") }, 2),
    ]);

    await expect(mock.service.createOrder(1, dto)).rejects.toBeInstanceOf(
      BadRequestException,
    );

    expect(mock.tx.product.updateMany).not.toHaveBeenCalled();
    expect(mock.tx.order.create).not.toHaveBeenCalled();
    expect(mock.tx.cartItem.deleteMany).not.toHaveBeenCalled();
  });

  it("rejects a subtotal that exceeds the maximum amount before persistence", async () => {
    setupCart(mock.tx, [
      cartItem({ id: 1, price: new Prisma.Decimal("500000000.000") }, 1),
      cartItem({ id: 2, price: new Prisma.Decimal("500000000.000") }, 1),
    ]);

    await expect(mock.service.createOrder(1, dto)).rejects.toBeInstanceOf(
      BadRequestException,
    );

    expect(mock.tx.product.updateMany).not.toHaveBeenCalled();
    expect(mock.tx.order.create).not.toHaveBeenCalled();
    expect(mock.tx.cartItem.deleteMany).not.toHaveBeenCalled();
  });
});
