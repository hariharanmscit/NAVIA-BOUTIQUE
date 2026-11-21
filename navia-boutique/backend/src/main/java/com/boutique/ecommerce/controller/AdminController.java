package com.boutique.ecommerce.controller;

import com.boutique.ecommerce.dto.DashboardStatsDto;
import com.boutique.ecommerce.dto.ProductDto;
import com.boutique.ecommerce.dto.ProductFilter;
import com.boutique.ecommerce.service.AdminService;
import com.boutique.ecommerce.service.ProductService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;
    private final ProductService productService;

    @GetMapping("/dashboard")
    public DashboardStatsDto dashboard() {
        return adminService.getDashboardStats();
    }

    /**
     * Admin product list - includes inactive (archived) products.
     * status = all | active | inactive | low-stock
     */
    @GetMapping("/products")
    public Page<ProductDto> products(@RequestParam(required = false) String q,
                                     @RequestParam(required = false) UUID categoryId,
                                     @RequestParam(defaultValue = "all") String status,
                                     @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        ProductFilter.ProductFilterBuilder f = ProductFilter.builder().q(q).categoryId(categoryId);
        switch (status) {
            case "active" -> f.active(true);
            case "inactive" -> f.active(false);
            case "featured" -> f.featured(true);
            case "low-stock" -> f.maxStock(AdminService.LOW_STOCK_THRESHOLD);
            default -> { }
        }
        return productService.search(f.build(), pageable);
    }

    @GetMapping("/products/{id}")
    public ProductDto product(@PathVariable UUID id) {
        return productService.getById(id);
    }

    /** Quick toggles from the product table: {"isActive": false} or {"isFeatured": true}. */
    @PatchMapping("/products/{id}/flags")
    public ProductDto flags(@PathVariable UUID id, @RequestBody Map<String, Boolean> body) {
        return productService.setFlags(id, body.get("isActive"), body.get("isFeatured"));
    }

    @PatchMapping("/products/{id}/stock")
    public ProductDto stock(@PathVariable UUID id, @RequestBody Map<String, Integer> body) {
        Integer qty = body.get("stockQuantity");
        return productService.adjustStock(id, qty == null ? -1 : qty);
    }
}
