import {
  Body,
  Controller,
  Delete,
  ParseIntPipe,
  BadRequestException,
  DefaultValuePipe,
  Get,
  Query,
  Param,
  Patch,
  Post,
  UseGuards,
  Req
} from "@nestjs/common";
import { UpdateProductStockDto } from "./dto/update-product-stock.dto/update-product-stock.dto.js";
import { UpdateCustomerStatusDto } from "./dto/update-customer-status.dto/update-customer-status.dto.js";
import { CreateCategoryDto } from "./dto/create-category.dto/create-category.dto.js";
import { UpdateCategoryDto } from "./dto/update-category.dto/update-category.dto.js";
import { FindAdminOrdersQueryDto } from "./dto/find-admin-orders-query.dto/find-admin-orders-query.dto.js";
import { UpdateOrderStatusDto } from "./dto/update-order-status.dto/update-order-status.dto.js";
import { UpdatePaymentStatusDto } from "./dto/update-payment-status.dto/update-payment-status.dto.js";
import { ApiQuery } from "@nestjs/swagger";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";

import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard/jwt-auth.guard.js";
import { RolesGuard } from "../auth/guards/roles/roles.guard.js";
import { Roles } from "../auth/decorators/roles/roles.decorator.js";

import { AdminService } from "./admin.service.js";
import { CreateProductDto } from "./dto/create-product.dto/create-product.dto.js";
import { UpdateProductDto } from "./dto/update-product.dto/update-product.dto.js";

@ApiTags("Admin")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN")
@Controller("admin")
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get("products")
  @ApiOperation({ summary: "List all products (including inactive)" })
  findAllProducts() {
    return this.adminService.findAllProducts();
  }

  @Post("products")
  @ApiOperation({ summary: "Create a new product" })
  createProduct(@Body() dto: CreateProductDto) {
    return this.adminService.createProduct(dto);
  }

  @Patch("products/:id")
  @ApiOperation({ summary: "Update an existing product" })
  updateProduct(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateProductDto,
  ) {
    return this.adminService.updateProduct(id, dto);
  }

  @Delete("products/:id")
  @ApiOperation({ summary: "Deactivate a product" })
  deactivateProduct(
    @Param("id", ParseIntPipe) id: number,
  ) {
    return this.adminService.deactivateProduct(id);
  }


  @Get("categories")
  @ApiOperation({ summary: "List all categories with product counts" })
  findAllCategories() {
    return this.adminService.findAllCategories();
  }

  @Post("categories")
  @ApiOperation({ summary: "Create a category" })
  createCategory(@Body() dto: CreateCategoryDto) {
    return this.adminService.createCategory(dto);
  }

  @Patch("categories/:id")
  @ApiOperation({ summary: "Update a category" })
  updateCategory(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.adminService.updateCategory(id, dto);
  }

  @Delete("categories/:id")
  @ApiOperation({ summary: "Delete an empty category" })
  deleteCategory(@Param("id", ParseIntPipe) id: number) {
    return this.adminService.deleteCategory(id);
  }

@Get("orders")
@ApiOperation({ summary: "Get all orders with pagination" })
@ApiQuery({
  name: "page",
  required: false,
  type: Number,
  example: 1,
})
@ApiQuery({
  name: "limit",
  required: false,
  type: Number,
  example: 10,
})
findAllOrders(
  @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
  @Query("limit", new DefaultValuePipe(10), ParseIntPipe) limit: number,
) {
  if (page < 1) {
    throw new BadRequestException("Page must be at least 1");
  }

  if (limit < 1 || limit > 50) {
    throw new BadRequestException("Limit must be between 1 and 50");
  }

  return this.adminService.findAllOrders({ page, limit });
}

  @Get("orders/:id")
  @ApiOperation({ summary: "View an order and its details" })
  findOrderById(@Param("id", ParseIntPipe) id: number) {
    return this.adminService.findOrderById(id);
  }

  @Patch("orders/:id/status")
  @ApiOperation({ summary: "Update order fulfillment status" })
  updateOrderStatus(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.adminService.updateOrderStatus(id, dto);
  }

  @Patch("orders/:id/payment-status")
  @ApiOperation({ summary: "Update order payment status" })
  updatePaymentStatus(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdatePaymentStatusDto,
  ) {
    return this.adminService.updatePaymentStatus(id, dto);
  }

@Get("customers")
@ApiOperation({ summary: "Get all customers with pagination" })
@ApiQuery({
  name: "page",
  required: false,
  type: Number,
  example: 1,
})
@ApiQuery({
  name: "limit",
  required: false,
  type: Number,
  example: 10,
})
findAllCustomers(
  @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
  @Query("limit", new DefaultValuePipe(10), ParseIntPipe) limit: number,
) {
  if (page < 1) {
    throw new BadRequestException("Page must be at least 1");
  }

  if (limit < 1 || limit > 50) {
    throw new BadRequestException("Limit must be between 1 and 50");
  }

  return this.adminService.findAllCustomers({ page, limit });
}

  @Get("customers/:id")
  @ApiOperation({ summary: "View a customer profile and recent orders" })
  findCustomerById(@Param("id", ParseIntPipe) id: number) {
    return this.adminService.findCustomerById(id);
  }

  @Patch("customers/:id/status")
  @ApiOperation({ summary: "Activate or deactivate a customer account" })
  updateCustomerStatus(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateCustomerStatusDto,
    @Req() request: { user: { userId: number } },
  ) {
    return this.adminService.updateCustomerStatus(
      id,
      request.user.userId,
      dto,
    );
  }


  @Get("inventory/summary")
  @ApiOperation({ summary: "Get inventory statistics and stock alerts" })
  getInventorySummary() {
    return this.adminService.getInventorySummary();
  }

@Get("inventory/products")
@ApiOperation({
  summary: "List and filter product inventory",
})
@ApiQuery({
  name: "page",
  required: false,
  type: Number,
  example: 1,
})
@ApiQuery({
  name: "limit",
  required: false,
  type: Number,
  example: 10,
})
@ApiQuery({
  name: "status",
  required: false,
  enum: ["ALL", "LOW_STOCK", "OUT_OF_STOCK", "IN_STOCK"],
})
@ApiQuery({
  name: "threshold",
  required: false,
  type: Number,
  example: 5,
})
findInventoryProducts(
  @Query("page", new DefaultValuePipe(1), ) page: number,
  @Query("limit", new DefaultValuePipe(10), ParseIntPipe) limit: number,
  @Query("status") status = "ALL",
  @Query("threshold", new DefaultValuePipe(5), ParseIntPipe)
  threshold: number,
) {
  if (page < 1) {
    throw new BadRequestException("Page must be at least 1");
  }

  if (limit < 1 || limit > 50) {
    throw new BadRequestException("Limit must be between 1 and 50");
  }

  if (!["ALL", "LOW_STOCK", "OUT_OF_STOCK", "IN_STOCK"].includes(status)) {
    throw new BadRequestException("Invalid inventory status");
  }

  if (threshold < 0 || threshold > 100000) {
    throw new BadRequestException("Threshold must be between 0 and 100000");
  }

  return this.adminService.findInventoryProducts({
    page,
    limit,
    status,
    threshold,
  });
}

  @Patch("inventory/products/:id/stock")
  @ApiOperation({ summary: "Update product stock quantity" })
  updateProductStock(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateProductStockDto,
  ) {
    return this.adminService.updateProductStock(id, dto);
  }

}
