import {
    Controller,
    Get,
    UseGuards,
    Query
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { FindSalesQueryDto } from "./dto/find-sales-query/find-sales-query.js";
import { FindTopProductsQueryDto } from "./dto/find-top-products-query/find-top-products-query.js";
import { JwtAuthGuard } from "../../auth/guards/jwt-auth.guard/jwt-auth.guard.js";
import { RolesGuard } from "../../auth/guards/roles/roles.guard.js";
import { Roles } from "../../auth/decorators/roles/roles.decorator.js";
import {
  BadRequestException,
  DefaultValuePipe,
  ParseIntPipe,
} from "@nestjs/common";

import { ApiQuery } from "@nestjs/swagger";
import { DashboardService } from "./dashboard.service.js";

@ApiTags("Admin Dashboard")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN")
@Controller("admin/dashboard")
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get("overview")
  @ApiOperation({
    summary: "Get admin dashboard overview statistics",
  })
  getOverview() {
    return this.dashboardService.getOverview();
  }

  @Get("sales")
  @ApiOperation({
    summary: "Get daily sales and revenue analytics",
  })
  getSales(@Query() query: FindSalesQueryDto) {
    return this.dashboardService.getSales(query);
 }

@Get("recent-orders")
@ApiOperation({
  summary: "Get the most recent customer orders",
})
@ApiQuery({
  name: "limit",
  required: false,
  type: Number,
  example: 5,
  minimum: 1,
  maximum: 20,
})
getRecentOrders(
  @Query("limit", new DefaultValuePipe(5), ParseIntPipe)
  limit: number,
) {
  if (limit < 1 || limit > 20) {
    throw new BadRequestException(
      "Limit must be between 1 and 20",
    );
  }

  return this.dashboardService.getRecentOrders(limit);
}

@Get("order-stats")
@ApiOperation({
  summary: "Get order counts grouped by order status",
})
getOrderStats() {
  return this.dashboardService.getOrderStats();
}

@Get("top-products")
@ApiOperation({
  summary: "Get the best-selling products",
})
@ApiQuery({
  name: "limit",
  required: false,
  type: Number,
  example: 5,
  minimum: 1,
  maximum: 20,
})
getTopProducts(@Query() query: FindTopProductsQueryDto) {
  return this.dashboardService.getTopProducts(query.limit);
}

}