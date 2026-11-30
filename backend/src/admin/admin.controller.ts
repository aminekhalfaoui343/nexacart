import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";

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
}
