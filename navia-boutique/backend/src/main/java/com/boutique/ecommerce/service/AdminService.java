package com.boutique.ecommerce.service;

import com.boutique.ecommerce.dto.DashboardStatsDto;
import com.boutique.ecommerce.repository.OrderRepository;
import com.boutique.ecommerce.repository.ProductRepository;
import com.boutique.ecommerce.repository.ProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AdminService {

    public static final int LOW_STOCK_THRESHOLD = 5;

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final ProfileRepository profileRepository;
    private final OrderService orderService;
    private final CategoryService categoryService;

    @Transactional(readOnly = true)
    public DashboardStatsDto getDashboardStats() {
        BigDecimal revenue = orderRepository.sumRevenue();
        long paidOrders = orderRepository.countNonCancelled();
        BigDecimal aov = paidOrders == 0 ? BigDecimal.ZERO
                : revenue.divide(BigDecimal.valueOf(paidOrders), 2, RoundingMode.HALF_UP);

        Map<String, Long> byStatus = new LinkedHashMap<>();
        OrderService.VALID_STATUSES.forEach(s -> byStatus.put(s, 0L));
        for (Object[] row : orderRepository.countByStatus()) {
            byStatus.put((String) row[0], (Long) row[1]);
        }

        return DashboardStatsDto.builder()
                .totalRevenue(revenue)
                .totalOrders(orderRepository.count())
                .totalProducts(productRepository.count())
                .activeProducts(productRepository.countByIsActiveTrue())
                .totalCustomers(profileRepository.countByRole("customer"))
                .lowStockProducts(productRepository.countByStockQuantityLessThanEqual(LOW_STOCK_THRESHOLD))
                .outOfStockProducts(productRepository.countByStockQuantity(0))
                .averageOrderValue(aov)
                .ordersByStatus(byStatus)
                .recentOrders(orderService.recent(6))
                .lowStockItems(productRepository.findLowStock(LOW_STOCK_THRESHOLD, PageRequest.of(0, 8))
                        .stream().map(ProductService::toDto).toList())
                .categories(categoryService.listAll())
                .build();
    }
}
