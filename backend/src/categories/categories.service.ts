
import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { Prisma } from "../generated/prisma/client.js";
import {
  moneyToString,
  moneyToStringOrNull,
} from "../common/money.js";

function serializeProduct<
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

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.category.findMany({
      orderBy: {
        name: "asc",
      },
      include: {
        _count: {
          select: {
            products: true,
          },
        },
      },
    });
  }

  async findOneBySlug(slug: string) {
    const category = await this.prisma.category.findUnique({
      where: {
        slug,
      },
      include: {
        products: {
          where: {
            isActive: true,
          },
          orderBy: {
            createdAt: "desc",
          },
        },
      },
    });

    if (!category) {
      throw new NotFoundException(
        `Category with slug "${slug}" not found`,
      );
    }

    return {
      ...category,
      products: category.products.map((product) =>
        serializeProduct(product),
      ),
    };
  }
}
