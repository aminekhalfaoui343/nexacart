import { beforeEach, describe, expect, it, vi } from "vitest";

import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { DashboardService } from "./dashboard.service.js";

function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function createMockPrisma() {
  const prisma = {
    order: {
      count: vi.fn(),
      aggregate: vi.fn(),
      findMany: vi.fn(),
    },
    user: {
      count: vi.fn(),
    },
    product: {
      count: vi.fn(),
      findMany: vi.fn(),
    },
    orderItem: {
      groupBy: vi.fn(),
      findMany: vi.fn(),
    },
    $transaction: vi.fn((operations: Promise<unknown>[]) =>
      Promise.all(operations),
    ),
  };

  return {
    service: new DashboardService(prisma as unknown as PrismaService),
    prisma,
  };
}

describe("DashboardService money handling", () => {
  let mock: ReturnType<typeof createMockPrisma>;

  beforeEach(() => {
    mock = createMockPrisma();
  });

  describe("getOverview", () => {
    it("serializes the revenue aggregate as a 3-decimal string", async () => {
      mock.prisma.order.count.mockResolvedValue(4);
      mock.prisma.user.count.mockResolvedValue(2);
      mock.prisma.product.count.mockResolvedValue(3);
      mock.prisma.order.aggregate.mockResolvedValue({
        _sum: { total: new Prisma.Decimal("1099.999") },
      });

      const overview = await mock.service.getOverview();

      expect(overview.totalRevenue).toBe("1099.999");
      expect(overview.totalOrders).toBe(4);
      expect(mock.prisma.order.aggregate).toHaveBeenCalledWith({
        where: {
          paymentStatus: "PAID",
          status: { not: "CANCELLED" },
        },
        _sum: { total: true },
      });
    });

    it("returns 0.000 for an empty revenue aggregate", async () => {
      mock.prisma.order.count.mockResolvedValue(0);
      mock.prisma.user.count.mockResolvedValue(0);
      mock.prisma.product.count.mockResolvedValue(0);
      mock.prisma.order.aggregate.mockResolvedValue({
        _sum: { total: null },
      });

      const overview = await mock.service.getOverview();

      expect(overview.totalRevenue).toBe("0.000");
    });
  });

  describe("getSales", () => {
    it("accumulates 3-decimal totals without floating-point drift", async () => {
      const dayStart = new Date();
      dayStart.setHours(0, 0, 0, 0);

      mock.prisma.order.findMany.mockResolvedValue([
        { createdAt: dayStart, total: new Prisma.Decimal("0.001") },
        { createdAt: dayStart, total: new Prisma.Decimal("0.002") },
        { createdAt: dayStart, total: new Prisma.Decimal("0.003") },
      ]);

      const sales = await mock.service.getSales({ days: 7 });

      const activeDay = sales.data.find((day) => day.orders === 3);
      expect(activeDay?.revenue).toBe("0.006");
      expect(sales.totalRevenue).toBe("0.006");
      expect(sales.totalOrders).toBe(3);
      expect(sales.period).toBe("7 days");

      expect(mock.prisma.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            paymentStatus: "PAID",
            status: { not: "CANCELLED" },
          }),
        }),
      );
    });

    it("returns zeroed daily revenue when there are no paid orders", async () => {
      mock.prisma.order.findMany.mockResolvedValue([]);

      const sales = await mock.service.getSales({ days: 2 });

      expect(sales.totalRevenue).toBe("0.000");
      expect(sales.totalOrders).toBe(0);
      expect(sales.data).toHaveLength(2);
      expect(sales.data.every((day) => day.revenue === "0.000")).toBe(true);
    });

    it("groups orders by local calendar date around midnight", async () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const startOfToday = new Date(today);

      const endOfToday = new Date(today);
      endOfToday.setHours(23, 59, 59, 999);

      const justBeforeMidnightYesterday = new Date(today);
      justBeforeMidnightYesterday.setDate(today.getDate() - 1);
      justBeforeMidnightYesterday.setHours(23, 59, 59, 999);

      mock.prisma.order.findMany.mockResolvedValue([
        {
          createdAt: justBeforeMidnightYesterday,
          total: new Prisma.Decimal("2.000"),
        },
        {
          createdAt: startOfToday,
          total: new Prisma.Decimal("1.000"),
        },
        {
          createdAt: endOfToday,
          total: new Prisma.Decimal("3.000"),
        },
      ]);

      const sales = await mock.service.getSales({ days: 2 });

      const yesterday = sales.data.find(
        (day) => day.date === localDateKey(justBeforeMidnightYesterday),
      );
      const todayBucket = sales.data.find(
        (day) => day.date === localDateKey(endOfToday),
      );

      expect(yesterday).toMatchObject({ orders: 1, revenue: "2.000" });
      expect(todayBucket).toMatchObject({ orders: 2, revenue: "4.000" });
      expect(sales.totalOrders).toBe(3);
      expect(sales.totalRevenue).toBe("6.000");
    });
  });

  describe("getTopProducts", () => {
    it("serializes top-product revenue with 3 decimal places", async () => {
      mock.prisma.orderItem.groupBy.mockResolvedValue([
        {
          productId: 1,
          _sum: {
            quantity: 2,
            lineTotal: new Prisma.Decimal("0.001"),
          },
        },
      ]);
      mock.prisma.product.findMany.mockResolvedValue([
        {
          id: 1,
          name: "Product",
          sku: "SKU-1",
          imageUrl: "https://example.com/p.webp",
          isActive: true,
        },
      ]);
      mock.prisma.orderItem.findMany.mockResolvedValue([]);

      const result = await mock.service.getTopProducts(5);

      expect(result.data[0]).toMatchObject({
        productId: 1,
        quantitySold: 2,
        revenue: "0.001",
        ordersCount: 0,
      });
      expect(mock.prisma.orderItem.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            order: {
              paymentStatus: "PAID",
              status: { not: "CANCELLED" },
            },
          }),
        }),
      );
    });

    it("returns an empty list when there are no matching order items", async () => {
      mock.prisma.orderItem.groupBy.mockResolvedValue([]);

      const result = await mock.service.getTopProducts(5);

      expect(result).toEqual({ data: [], total: 0 });
    });
  });

  describe("getRecentOrders", () => {
    it("preserves fields and serializes the order total", async () => {
      const createdAt = new Date("2026-01-02T00:00:00.000Z");
      mock.prisma.order.findMany.mockResolvedValue([
        {
          id: 1,
          orderNumber: "NC-1",
          status: "PENDING",
          paymentStatus: "PAID",
          total: new Prisma.Decimal("1099.999"),
          createdAt,
          user: {
            id: 2,
            firstName: "Ada",
            lastName: "Lovelace",
            email: "ada@example.com",
          },
          _count: { items: 2 },
        },
      ]);

      const result = await mock.service.getRecentOrders(5);

      expect(result.data[0]).toEqual({
        id: 1,
        orderNumber: "NC-1",
        status: "PENDING",
        paymentStatus: "PAID",
        total: "1099.999",
        createdAt,
        user: {
          id: 2,
          firstName: "Ada",
          lastName: "Lovelace",
          email: "ada@example.com",
        },
        _count: { items: 2 },
      });
      expect(result.total).toBe(1);
    });
  });
});
