package com.boutique.ecommerce.dto;

import lombok.*;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DashboardStatsDto {
    private BigDecimal totalRevenue;
    private long totalOrders;
    private long totalProducts;
    private long activeProducts;
    private long totalCustomers;
    private long lowStockProducts;
    private long outOfStockProducts;
    private BigDecimal averageOrderValue;
    private Map<String, Long> ordersByStatus;
    private List<OrderDto> recentOrders;
    private List<ProductDto> lowStockItems;
    private List<CategoryDto> categories;
}
