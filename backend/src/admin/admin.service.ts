import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateProductDto } from "./dto/create-product.dto/create-product.dto.js";
import { UpdateProductDto } from "./dto/update-product.dto/update-product.dto.js";

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  // List all products, including inactive products
  async findAllProducts() {
    return this.prisma.product.findMany({
      include: {
        category: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });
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

    return this.prisma.product.create({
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

    return this.prisma.product.update({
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
  }

  // Soft delete: deactivate instead of permanently deleting
  async deactivateProduct(id: number) {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException("Product not found");
    }

    return this.prisma.product.update({
      where: { id },
      data: {
        isActive: false,
      },
      include: {
        category: true,
      },
    });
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
}
