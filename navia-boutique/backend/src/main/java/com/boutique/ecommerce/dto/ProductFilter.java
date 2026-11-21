package com.boutique.ecommerce.dto;

import lombok.*;
import java.math.BigDecimal;
import java.util.UUID;

/** Query options for the product catalogue. All fields are optional. */
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ProductFilter {
    private UUID categoryId;
    private String categorySlug;
    private String q;
    private BigDecimal minPrice;
    private BigDecimal maxPrice;
    private Boolean inStock;
    private Boolean featured;
    private Boolean onSale;
    /** null = any, true = active only, false = inactive only (admin). */
    private Boolean active;
    private Integer maxStock;
}
