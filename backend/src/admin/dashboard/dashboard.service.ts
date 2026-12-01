import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service.js";
import { FindSalesQueryDto } from "./dto/find-sales-query/find-sales-query.js";
import { FindRecentOrdersQueryDto } from "./dto/find-recent-orders-query/find-recent-orders-query.js";

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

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
      totalRevenue: Number(revenueResult._sum.total ?? 0),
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
        { revenue: number; orders: number }
    >();

    for (let i = 0; i < days; i++) {
        const date = new Date(startDate);
        date.setDate(date.getDate() + i);

        const key = date.toISOString().slice(0, 10);

        salesByDay.set(key, {
        revenue: 0,
        orders: 0,
        });
    }

    for (const order of orders) {
        const key = order.createdAt.toISOString().slice(0, 10);
        const day = salesByDay.get(key);

        if (day) {
        day.revenue += Number(order.total);
        day.orders += 1;
        }
    }

    const data = Array.from(salesByDay.entries()).map(
        ([date, values]) => ({
        date,
        revenue: Number(values.revenue.toFixed(2)),
        orders: values.orders,
        }),
    );

    return {
        period: `${days} days`,
        totalRevenue: Number(
        data.reduce((sum, day) => sum + day.revenue, 0).toFixed(2),
        ),
        totalOrders: data.reduce((sum, day) => sum + day.orders, 0),
        data,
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
        data: orders,
        total: orders.length,
    };
 }
}