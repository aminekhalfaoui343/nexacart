import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service.js";
import { OrderStatus, Prisma } from "../../generated/prisma/client.js";
import {
  moneyToString,
  sumMoney,
  toMoney,
} from "../../common/money.js";
import { FindSalesQueryDto } from "./dto/find-sales-query/find-sales-query.js";

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  private toLocalDateKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  async getOverview() {
    const [
      totalOrders,
      pendingOrders,
      totalCustomers,
      totalProducts,
      lowStockProducts,
      outOfStockProducts,
      revenueResult,
    ] = await this.prisma.$transaction([
      this.prisma.order.count(),

      this.prisma.order.count({
        where: { status: "PENDING" },
      }),

      this.prisma.user.count({
        where: { role: "CUSTOMER" },
      }),

      this.prisma.product.count({
        where: { isActive: true },
      }),

      this.prisma.product.count({
        where: {
          isActive: true,
          stock: { gt: 0, lte: 5 },
        },
      }),

      this.prisma.product.count({
        where: {
          isActive: true,
          stock: 0,
        },
      }),

      this.prisma.order.aggregate({
        where: {
          paymentStatus: "PAID",
          status: { not: "CANCELLED" },
        },
        _sum: {
          total: true,
        },
      }),
    ]);

    return {
      totalOrders,
      pendingOrders,
      totalCustomers,
      totalProducts,
      lowStockProducts,
      outOfStockProducts,
      totalRevenue: moneyToString(revenueResult._sum.total ?? toMoney("0")),
    };
  }

  async getSales(query: FindSalesQueryDto) {
    const days = query.days ?? 7;

    const endDate = new Date();
    endDate.setHours(23, 59, 59, 999);

    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - (days - 1));
    startDate.setHours(0, 0, 0, 0);

    const orders = await this.prisma.order.findMany({
        where: {
        createdAt: {
            gte: startDate,
            lte: endDate,
        },
        paymentStatus: "PAID",
        status: { not: "CANCELLED" },
        },
        select: {
        createdAt: true,
        total: true,
        },
    });

    const salesByDay = new Map<
        string,
        { revenue: Prisma.Decimal; orders: number }
    >();

    for (let i = 0; i < days; i++) {
        const date = new Date(startDate);
        date.setDate(date.getDate() + i);

        const key = this.toLocalDateKey(date);

        salesByDay.set(key, {
        revenue: toMoney("0"),
        orders: 0,
        });
    }

    for (const order of orders) {
        const key = this.toLocalDateKey(order.createdAt);
        const day = salesByDay.get(key);

        if (day) {
        day.revenue = day.revenue.plus(order.total);
        day.orders += 1;
        }
    }

    const dailyData = Array.from(salesByDay.entries()).map(
        ([date, values]) => ({
        date,
        revenue: values.revenue,
        orders: values.orders,
        }),
    );

    return {
        period: `${days} days`,
        totalRevenue: moneyToString(
        sumMoney(dailyData.map((day) => day.revenue)),
        ),
        totalOrders: dailyData.reduce((sum, day) => sum + day.orders, 0),
        data: dailyData.map((day) => ({
        date: day.date,
        revenue: moneyToString(day.revenue),
        orders: day.orders,
        })),
    };
  }
  
  async getOrderStats() {
    const [grouped, total] = await this.prisma.$transaction([
      this.prisma.order.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
      this.prisma.order.count(),
    ]);

    const countsByStatus = new Map(
      grouped.map((row) => [row.status, row._count._all]),
    );

    const data = Object.values(OrderStatus).map((status) => {
      const count = countsByStatus.get(status) ?? 0;
      const percentage =
        total === 0 ? 0 : Number(((count / total) * 100).toFixed(2));

      return {
        status,
        count,
        percentage,
      };
    });

    return {
      data,
      total,
    };
  }

  async getTopProducts(limit: number) {
    const where: Prisma.OrderItemWhereInput = {
      productId: { not: null },
      order: {
        paymentStatus: "PAID",
        status: { not: "CANCELLED" },
      },
    };

    const grouped = await this.prisma.orderItem.groupBy({
      by: ["productId"],
      where,
      _sum: {
        quantity: true,
        lineTotal: true,
      },
      orderBy: [
        { _sum: { quantity: "desc" } },
        { _sum: { lineTotal: "desc" } },
        { productId: "asc" },
      ],
      take: limit,
    });

    const productIds = grouped
      .map((row) => row.productId)
      .filter((productId): productId is number => productId !== null);

    if (productIds.length === 0) {
      return {
        data: [],
        total: 0,
      };
    }

    const [products, orderItems] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where: {
          id: { in: productIds },
        },
        select: {
          id: true,
          name: true,
          sku: true,
          imageUrl: true,
          isActive: true,
        },
      }),

      this.prisma.orderItem.findMany({
        where: {
          ...where,
          productId: { in: productIds },
        },
        select: {
          productId: true,
          orderId: true,
          productName: true,
          productSku: true,
          imageUrl: true,
        },
        distinct: ["productId", "orderId"],
      }),
    ]);

    const productById = new Map(
      products.map((product) => [product.id, product]),
    );

    const snapshotByProductId = new Map<
      number,
      { productName: string; productSku: string; imageUrl: string }
    >();

    const ordersByProductId = new Map<number, number>();

    for (const item of orderItems) {
      if (item.productId === null) {
        continue;
      }

      if (!snapshotByProductId.has(item.productId)) {
        snapshotByProductId.set(item.productId, {
          productName: item.productName,
          productSku: item.productSku,
          imageUrl: item.imageUrl,
        });
      }

      ordersByProductId.set(
        item.productId,
        (ordersByProductId.get(item.productId) ?? 0) + 1,
      );
    }

    const data = grouped.flatMap((row) => {
      if (row.productId === null) {
        return [];
      }

      const productId = row.productId;
      const product = productById.get(productId);
      const snapshot = snapshotByProductId.get(productId);
      const productUnavailable = !product || !product.isActive;

      return [
        {
          productId,
          name: productUnavailable
            ? snapshot?.productName ?? product?.name ?? null
            : product.name,
          sku: productUnavailable
            ? snapshot?.productSku ?? product?.sku ?? null
            : product.sku,
          imageUrl: productUnavailable
            ? snapshot?.imageUrl ?? product?.imageUrl ?? null
            : product.imageUrl,
          quantitySold: Number(row._sum.quantity ?? 0),
          revenue: moneyToString(
            row._sum.lineTotal ?? toMoney("0"),
          ),
          ordersCount: ordersByProductId.get(productId) ?? 0,
        },
      ];
    });

    return {
      data,
      total: data.length,
    };
  }

  async getRecentOrders(limit: number) {

    const orders = await this.prisma.order.findMany({
        take: limit,
        orderBy: {
        createdAt: "desc",
        },
        select: {
        id: true,
        orderNumber: true,
        status: true,
        paymentStatus: true,
        total: true,
        createdAt: true,
        user: {
            select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            },
        },
        _count: {
            select: {
            items: true,
            },
        },
        },
    });

    return {
        data: orders.map((order) => ({
        ...order,
        total: moneyToString(order.total),
        })),
        total: orders.length,
    };
 }
}