import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { FindInventoryQueryDto } from "./dto/find-inventory-query.dto/find-inventory-query.dto.js";
import { UpdateProductStockDto } from "./dto/update-product-stock.dto/update-product-stock.dto.js";
import { ForbiddenException } from "@nestjs/common";
import { UpdateCustomerStatusDto } from "./dto/update-customer-status.dto/update-customer-status.dto.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateProductDto } from "./dto/create-product.dto/create-product.dto.js";
import { UpdateProductDto } from "./dto/update-product.dto/update-product.dto.js";
import { CreateCategoryDto } from "./dto/create-category.dto/create-category.dto.js";
import { UpdateCategoryDto } from "./dto/update-category.dto/update-category.dto.js";
import { BadRequestException } from "@nestjs/common";
import {
  OrderStatus,
  PaymentStatus,
  Prisma,
} from "../generated/prisma/client.js";
import {
  moneyToString,
  moneyToStringOrNull,
} from "../common/money.js";
import { FindAdminOrdersQueryDto } from "./dto/find-admin-orders-query.dto/find-admin-orders-query.dto.js";
import { UpdateOrderStatusDto } from "./dto/update-order-status.dto/update-order-status.dto.js";
import { UpdatePaymentStatusDto } from "./dto/update-payment-status.dto/update-payment-status.dto.js";

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  // List all products, including inactive products
  async findAllProducts() {
    const products = await this.prisma.product.findMany({
      include: {
        category: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return products.map((product) => this.serializeProduct(product));
  }

  // Create a new product
  async createProduct(dto: CreateProductDto) {
    const category = await this.prisma.category.findUnique({
      where: { id: dto.categoryId },
    });

    if (!category) {
      throw new NotFoundException("Category not found");
    }

    const existingProduct = await this.prisma.product.findFirst({
      where: {
        OR: [
          { sku: dto.sku },
          { slug: this.generateSlug(dto.name) },
        ],
      },
    });

    if (existingProduct) {
      throw new ConflictException(
        "A product with this SKU or slug already exists",
      );
    }

    const product = await this.prisma.product.create({
      data: {
        name: dto.name,
        slug: this.generateSlug(dto.name),
        description: dto.description,
        brand: dto.brand,
        sku: dto.sku,
        price: dto.price,
        originalPrice: dto.originalPrice,
        rating: dto.rating ?? 0,
        reviewsCount: dto.reviewsCount ?? 0,
        badge: dto.badge,
        imageUrl: dto.imageUrl,
        stock: dto.stock,
        isActive: dto.isActive ?? true,
        categoryId: dto.categoryId,
      },
      include: {
        category: true,
      },
    });

    return this.serializeProduct(product);
  }

  // Update an existing product
  async updateProduct(id: number, dto: UpdateProductDto) {
    const existingProduct = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!existingProduct) {
      throw new NotFoundException("Product not found");
    }

    const newSlug = dto.name
      ? this.generateSlug(dto.name)
      : undefined;

    if (dto.categoryId !== undefined) {
      const category = await this.prisma.category.findUnique({
        where: { id: dto.categoryId },
      });

      if (!category) {
        throw new NotFoundException("Category not found");
      }
    }

    const duplicate = await this.prisma.product.findFirst({
      where: {
        id: { not: id },
        OR: [
          ...(dto.sku ? [{ sku: dto.sku }] : []),
          ...(newSlug ? [{ slug: newSlug }] : []),
        ],
      },
    });

    if (duplicate) {
      throw new ConflictException(
        "Another product already uses this SKU or slug",
      );
    }

    const product = await this.prisma.product.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && {
          name: dto.name,
          slug: newSlug,
        }),
        ...(dto.description !== undefined && {
          description: dto.description,
        }),
        ...(dto.brand !== undefined && { brand: dto.brand }),
        ...(dto.sku !== undefined && { sku: dto.sku }),
        ...(dto.price !== undefined && { price: dto.price }),
        ...(dto.originalPrice !== undefined && {
          originalPrice: dto.originalPrice,
        }),
        ...(dto.rating !== undefined && { rating: dto.rating }),
        ...(dto.reviewsCount !== undefined && {
          reviewsCount: dto.reviewsCount,
        }),
        ...(dto.badge !== undefined && { badge: dto.badge }),
        ...(dto.imageUrl !== undefined && {
          imageUrl: dto.imageUrl,
        }),
        ...(dto.stock !== undefined && { stock: dto.stock }),
        ...(dto.isActive !== undefined && {
          isActive: dto.isActive,
        }),
        ...(dto.categoryId !== undefined && {
          categoryId: dto.categoryId,
        }),
      },
      include: {
        category: true,
      },
    });

    return this.serializeProduct(product);
  }

  // Soft delete: deactivate instead of permanently deleting
  async deactivateProduct(id: number) {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException("Product not found");
    }

    const updated = await this.prisma.product.update({
      where: { id },
      data: {
        isActive: false,
      },
      include: {
        category: true,
      },
    });

    return this.serializeProduct(updated);
  }

  private serializeProduct<
    T extends {
      price: Prisma.Decimal;
      originalPrice: Prisma.Decimal | null;
    },
  >(product: T) {
    return {
      ...product,
      price: moneyToString(product.price),
      originalPrice: moneyToStringOrNull(product.originalPrice),
    };
  }

  private serializeOrder<
    T extends {
      subtotal: Prisma.Decimal;
      shippingCost: Prisma.Decimal;
      discount: Prisma.Decimal;
      total: Prisma.Decimal;
      items: {
        unitPrice: Prisma.Decimal;
        lineTotal: Prisma.Decimal;
      }[];
    },
  >(order: T) {
    return {
      ...order,
      subtotal: moneyToString(order.subtotal),
      shippingCost: moneyToString(order.shippingCost),
      discount: moneyToString(order.discount),
      total: moneyToString(order.total),
      items: order.items.map((item) => ({
        ...item,
        unitPrice: moneyToString(item.unitPrice),
        lineTotal: moneyToString(item.lineTotal),
      })),
    };
  }

  private serializeCustomerOrder<
    T extends { total: Prisma.Decimal },
  >(order: T) {
    return {
      ...order,
      total: moneyToString(order.total),
    };
  }

  private generateSlug(name: string): string {
    return name
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  // Category methods
  async findAllCategories() {
    return this.prisma.category.findMany({
      include: {
        _count: {
          select: { products: true },
        },
      },
      orderBy: { name: "asc" },
    });
  }

  async createCategory(dto: CreateCategoryDto) {
    const slug = this.generateSlug(dto.name);

    if (!slug) {
      throw new ConflictException("Category name cannot generate a valid slug");
    }

    const existingCategory = await this.prisma.category.findUnique({
      where: { slug },
    });

    if (existingCategory) {
      throw new ConflictException("A category with this name already exists");
    }

    return this.prisma.category.create({
      data: {
        name: dto.name.trim(),
        slug,
        description: dto.description,
      },
    });
  }

  async updateCategory(id: number, dto: UpdateCategoryDto) {
    const existingCategory = await this.prisma.category.findUnique({
      where: { id },
    });

    if (!existingCategory) {
      throw new NotFoundException("Category not found");
    }

    const newSlug =
      dto.name !== undefined ? this.generateSlug(dto.name) : undefined;

    if (newSlug !== undefined && !newSlug) {
      throw new ConflictException("Category name cannot generate a valid slug");
    }

    if (newSlug !== undefined) {
      const duplicate = await this.prisma.category.findFirst({
        where: {
          slug: newSlug,
          id: { not: id },
        },
      });

      if (duplicate) {
        throw new ConflictException("Another category already uses this name");
      }
    }

    return this.prisma.category.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && {
          name: dto.name.trim(),
          slug: newSlug,
        }),
        ...(dto.description !== undefined && {
          description: dto.description,
        }),
      },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });
  }

  async deleteCategory(id: number) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    if (!category) {
      throw new NotFoundException("Category not found");
    }

    if (category._count.products > 0) {
      throw new ConflictException(
        "Cannot delete a category that contains products",
      );
    }

    return this.prisma.category.delete({
      where: { id },
    });
  }

  // Order methods
  async findAllOrders(query: {
  page: number;
  limit: number;
}) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const [orders, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        skip,
        take: limit,
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          items: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.order.count(),
    ]);

    return {
      data: orders.map((order) => this.serializeOrder(order)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOrderById(id: number) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        items: true,
      },
    });

    if (!order) {
      throw new NotFoundException("Order not found");
    }

    return this.serializeOrder(order);
  }

  async updateOrderStatus(id: number, dto: UpdateOrderStatusDto) {
    const order = await this.prisma.order.findUnique({
      where: { id },
    });

    if (!order) {
      throw new NotFoundException("Order not found");
    }

    if (order.status === OrderStatus.CANCELLED) {
      throw new BadRequestException("A cancelled order cannot be updated");
    }

    if (dto.status === OrderStatus.CANCELLED) {
      throw new BadRequestException(
        "Use the cancellation workflow to cancel an order",
      );
    }

    const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
      PENDING: [OrderStatus.CONFIRMED],
      CONFIRMED: [OrderStatus.PROCESSING],
      PROCESSING: [OrderStatus.SHIPPED],
      SHIPPED: [OrderStatus.DELIVERED],
      DELIVERED: [],
      CANCELLED: [],
    };

    if (
      dto.status !== order.status &&
      !allowedTransitions[order.status].includes(dto.status)
    ) {
      throw new BadRequestException(
        `Cannot change order status from ${order.status} to ${dto.status}`,
      );
    }

    const updated = await this.prisma.order.update({
      where: { id },
      data: { status: dto.status },
      include: { items: true },
    });

    return this.serializeOrder(updated);
  }

  async updatePaymentStatus(id: number, dto: UpdatePaymentStatusDto) {
    const order = await this.prisma.order.findUnique({
      where: { id },
    });

    if (!order) {
      throw new NotFoundException("Order not found");
    }

    if (order.status === OrderStatus.CANCELLED) {
      throw new BadRequestException(
        "Payment status cannot be changed for a cancelled order",
      );
    }

    if (
      order.paymentStatus === PaymentStatus.PAID &&
      dto.status !== PaymentStatus.PAID
    ) {
      throw new BadRequestException(
        "A paid order cannot be reverted without a refund workflow",
      );
    }

    const updated = await this.prisma.order.update({
      where: { id },
      data: { paymentStatus: dto.status },
      include: { items: true },
    });

    return this.serializeOrder(updated);
  }

// Customers Methods
async findAllCustomers(query: {
  page: number;
  limit: number;
}) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const where = { role: "CUSTOMER" as const };

    const [customers, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          isActive: true,
          createdAt: true,
          _count: {
            select: { orders: true },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: customers,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findCustomerById(id: number) {
    const customer = await this.prisma.user.findFirst({
      where: {
        id,
        role: "CUSTOMER",
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        orders: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            paymentStatus: true,
            total: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
          take: 5,
        },
        _count: {
          select: { orders: true },
        },
      },
    });

    if (!customer) {
      throw new NotFoundException("Customer not found");
    }

    return {
      ...customer,
      orders: customer.orders.map((order) =>
        this.serializeCustomerOrder(order),
      ),
    };
  }

  async updateCustomerStatus(
    id: number,
    actorUserId: number,
    dto: UpdateCustomerStatusDto,
  ) {
    if (id === actorUserId) {
      throw new ForbiddenException(
        "You cannot change your own administrator account status here",
      );
    }

    const customer = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        role: true,
      },
    });

    if (!customer || customer.role !== "CUSTOMER") {
      throw new NotFoundException("Customer not found");
    }

    return this.prisma.user.update({
      where: { id },
      data: { isActive: dto.isActive },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        isActive: true,
        updatedAt: true,
      },
    });
  }

  // Inventory methods
  async getInventorySummary() {
    const [totalProducts, outOfStock, lowStock, stockAggregate] =
      await this.prisma.$transaction([
        this.prisma.product.count(),
        this.prisma.product.count({
          where: { stock: 0 },
        }),
        this.prisma.product.count({
          where: {
            stock: {
              gt: 0,
              lte: 5,
            },
          },
        }),
        this.prisma.product.aggregate({
          _sum: { stock: true },
        }),
      ]);

    return {
      totalProducts,
      outOfStock,
      lowStock,
      inStock: totalProducts - outOfStock - lowStock,
      totalUnits: stockAggregate._sum.stock ?? 0,
      lowStockThreshold: 5,
    };
  }

async findInventoryProducts(query: {
  page: number;
  limit: number;
  status: string;
  threshold: number;
}) {
    const { page, limit, status, threshold } = query;
    const skip = (page - 1) * limit;

    let where = {};

    if (query.status === "LOW_STOCK") {
      where = {
        stock: { gt: 0, lte: threshold },
      };
    } else if (query.status === "OUT_OF_STOCK") {
      where = {
        stock: 0,
      };
    } else if (query.status === "IN_STOCK") {
      where = {
        stock: { gt: threshold },
      };
    }

    const [products, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        include: {
          category: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
        },
        orderBy: [
          { stock: "asc" },
          { name: "asc" },
        ],
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data: products.map((product) => this.serializeProduct(product)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        status: query.status ?? "ALL",
        threshold,
      },
    };
  }

  async updateProductStock(
    id: number,
    dto: UpdateProductStockDto,
  ) {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException("Product not found");
    }

    const updated = await this.prisma.product.update({
      where: { id },
      data: {
        stock: dto.stock,
      },
      include: {
        category: true,
      },
    });

    return this.serializeProduct(updated);
  }

}
