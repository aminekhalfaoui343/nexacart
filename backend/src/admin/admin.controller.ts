import {
  Body,
  Controller,
  Delete,
  Get,
  Query,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
  Req
} from "@nestjs/common";
import { UpdateCustomerStatusDto } from "./dto/update-customer-status.dto/update-customer-status.dto.js";
import { CreateCategoryDto } from "./dto/create-category.dto/create-category.dto.js";
import { UpdateCategoryDto } from "./dto/update-category.dto/update-category.dto.js";
import { FindAdminOrdersQueryDto } from "./dto/find-admin-orders-query.dto/find-admin-orders-query.dto.js";
import { UpdateOrderStatusDto } from "./dto/update-order-status.dto/update-order-status.dto.js";
import { UpdatePaymentStatusDto } from "./dto/update-payment-status.dto/update-payment-status.dto.js";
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
  @ApiOperation({ summary: "List all customer orders" })
  findAllOrders(@Query() query: FindAdminOrdersQueryDto) {
    return this.adminService.findAllOrders(query);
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
  @ApiOperation({ summary: "List all registered customers" })
  findAllCustomers(@Query() query: FindAdminOrdersQueryDto) {
    return this.adminService.findAllCustomers(query);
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

}
