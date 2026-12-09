import { FindProductsQueryDto } from "./dto/find-products-query.dto.js";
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
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  
  async findAll(query: FindProductsQueryDto) {
    const {
      page = 1,
      limit = 10,
      search,
      category,
      sort,
    } = query;

    const skip = (page - 1) * limit;

    const where = {
      isActive: true,

      ...(search && {
        OR: [
          {
            name: {
              contains: search,
              mode: "insensitive" as const,
            },
          },
          {
            brand: {
              contains: search,
              mode: "insensitive" as const,
            },
          },
        ],
      }),

      ...(category && {
        category: {
          slug: category,
        },
      }),
    };

    const orderBy =
      sort === "price_asc"
        ? { price: "asc" as const }
        : sort === "price_desc"
          ? { price: "desc" as const }
          : { createdAt: "desc" as const };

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
        orderBy,
      }),

      this.prisma.product.count({ where }),
    ]);

    return {
      data: products.map((product) => serializeProduct(product)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page < Math.ceil(total / limit),
        hasPreviousPage: page > 1,
      },
    };
  }


  async findOneById(id: number) {
    const product = await this.prisma.product.findFirst({
      where: {
        id,
        isActive: true,
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    return serializeProduct(product);
  }

  async findOneBySlug(slug: string) {
    const product = await this.prisma.product.findFirst({
      where: {
        slug,
        isActive: true,
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException(`Product with slug "${slug}" not found`);
    }

    return serializeProduct(product);
  }
}
