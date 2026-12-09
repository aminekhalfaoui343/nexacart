import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ForbiddenException
} from "@nestjs/common";
import { randomUUID } from "node:crypto";

import { PrismaService } from "../prisma/prisma.service.js";
import {
  isMoneyWithinCapacity,
  moneyToString,
  multiplyMoney,
  roundMoney,
  sumMoney,
  toMoney,
} from "../common/money.js";
import { CreateOrderDto } from "./dto/create-order.dto/create-order.dto.js";
import { FindOrdersQueryDto } from "./dto/find-orders-query.dto/find-orders-query.dto.js";

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async createOrder(userId: number, dto: CreateOrderDto) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Retrieve the customer's cart and its products.
      const cart = await tx.cart.findUnique({
        where: { userId },
        include: {
          items: {
            include: {
              product: true,
            },
          },
        },
      });

      if (!cart || cart.items.length === 0) {
        throw new BadRequestException("Your cart is empty");
      }

      // 2. Validate products and calculate line totals at millime precision.
      const lineItems = cart.items.map((item) => {
        const product = item.product;

        if (!product.isActive) {
          throw new BadRequestException(
            `${product.name} is no longer available`,
          );
        }

        if (product.stock < item.quantity) {
          throw new BadRequestException(
            `Insufficient stock for ${product.name}. Available: ${product.stock}`,
          );
        }

        const unitPrice = toMoney(product.price.toString());
        const lineTotal = multiplyMoney(unitPrice, item.quantity);

        if (!isMoneyWithinCapacity(lineTotal)) {
          throw new BadRequestException(
            `Line total for ${product.name} exceeds the maximum supported amount`,
          );
        }

        return { item, unitPrice, lineTotal };
      });

      const subtotal = sumMoney(
        lineItems.map((lineItem) => lineItem.lineTotal),
      );

      if (!isMoneyWithinCapacity(subtotal)) {
        throw new BadRequestException(
          "Order subtotal exceeds the maximum supported amount",
        );
      }

      // 3. Reserve stock using conditional database updates.
      // This protects against concurrent purchases of the last units.
      for (const item of cart.items) {
        const stockUpdate = await tx.product.updateMany({
          where: {
            id: item.productId,
            isActive: true,
            stock: {
              gte: item.quantity,
            },
          },
          data: {
            stock: {
              decrement: item.quantity,
            },
          },
        });

        if (stockUpdate.count !== 1) {
          throw new BadRequestException(
            `Insufficient stock for ${item.product.name}`,
          );
        }
      }

      // 4. Calculate order totals.
      const shippingCost = toMoney("0");
      const discount = toMoney("0");

      const total = roundMoney(
        subtotal.plus(shippingCost).minus(discount),
      );

      if (!isMoneyWithinCapacity(total)) {
        throw new BadRequestException(
          "Order total exceeds the maximum supported amount",
        );
      }

      // 5. Create the order and its historical item snapshots.
      const order = await tx.order.create({
        data: {
          orderNumber: `NC-${randomUUID()}`,
          userId,

          status: "PENDING",
          paymentStatus: "PENDING",
          paymentMethod: "CASH_ON_DELIVERY",

          subtotal: moneyToString(subtotal),
          shippingCost: moneyToString(shippingCost),
          discount: moneyToString(discount),
          total: moneyToString(total),

          customerEmail: dto.customerEmail.trim().toLowerCase(),
          customerPhone: dto.customerPhone.trim(),

          shippingAddress: dto.shippingAddress.trim(),
          shippingCity: dto.shippingCity.trim(),
          shippingState: dto.shippingState?.trim(),
          shippingPostalCode: dto.shippingPostalCode?.trim(),
          shippingCountry: dto.shippingCountry.trim(),
          notes: dto.notes?.trim(),

          items: {
            create: lineItems.map(({ item, unitPrice, lineTotal }) => ({
              productId: item.productId,
              productName: item.product.name,
              productSku: item.product.sku,
              imageUrl: item.product.imageUrl,
              unitPrice: moneyToString(unitPrice),
              quantity: item.quantity,
              lineTotal: moneyToString(lineTotal),
            })),
          },
        },
        include: {
          items: true,
        },
      });

      // 6. Empty the cart only after successful order creation.
      await tx.cartItem.deleteMany({
        where: {
          cartId: cart.id,
        },
      });

      return order;
    });
  }

  async findMyOrders(
    userId: number,
    query: FindOrdersQueryDto,
    ) {
        const page = query.page ?? 1;
        const limit = query.limit ?? 10;
        const skip = (page - 1) * limit;

        const [orders, total] = await this.prisma.$transaction([
            this.prisma.order.findMany({
                where: { userId },
                include: {
                    items: true,
            },
            orderBy: {
                createdAt: "desc",
            },
                skip,
                take: limit,
            }),

                this.prisma.order.count({
                where: { userId },
            }),
        ]);

        return {
            data: orders,
            meta: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
            hasNextPage: page * limit < total,
            hasPreviousPage: page > 1,
            },
        };
  }

  async findMyOrderById(userId: number, orderId: number) {
    const order = await this.prisma.order.findFirst({
      where: {
        id: orderId,
        userId,
      },
      include: {
        items: true,
      },
    });

    if (!order) {
      throw new NotFoundException("Order not found");
    }

    return order;
  }

  async cancelOrder(userId: number, orderId: number) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Find the customer's order
      const order = await tx.order.findFirst({
        where: {
          id: orderId,
          userId,
        },
        include: {
          items: true,
        },
      });

      if (!order) {
        throw new NotFoundException("Order not found");
      }

      // 2. Check whether cancellation is allowed
      if (
        order.status !== "PENDING" &&
        order.status !== "CONFIRMED"
      ) {
        throw new BadRequestException(
          "This order cannot be cancelled",
        );
      }

      // 3. Prevent cancellation of already-paid orders
      if (order.paymentStatus !== "PENDING") {
        throw new BadRequestException(
          "This order cannot be cancelled because its payment is not pending",
        );
      }

      // 4. Update status only if the order is still cancellable
      const result = await tx.order.updateMany({
        where: {
          id: orderId,
          userId,
          status: {
            in: ["PENDING", "CONFIRMED"],
          },
          paymentStatus: "PENDING",
        },
        data: {
          status: "CANCELLED",
        },
      });

      if (result.count !== 1) {
        throw new BadRequestException(
          "This order can no longer be cancelled",
        );
      }

      // 5. Restore stock for each purchased product
      for (const item of order.items) {
        if (item.productId !== null) {
          await tx.product.update({
            where: {
              id: item.productId,
            },
            data: {
              stock: {
                increment: item.quantity,
              },
            },
          });
        }
      }

      // 6. Return the updated order
      return tx.order.findUnique({
        where: {
          id: orderId,
        },
        include: {
          items: true,
        },
      });
    });
  }
}