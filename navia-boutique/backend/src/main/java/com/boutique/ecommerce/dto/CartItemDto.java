package com.boutique.ecommerce.dto;

import lombok.*;
import java.math.BigDecimal;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CartItemDto {
    private UUID id;
    private UUID productId;
    private String productName;
    private String productSlug;
    private String productImageUrl;
    private String categoryName;
    private BigDecimal unitPrice;
    private BigDecimal originalPrice;
    private Integer quantity;
    private String size;
    private BigDecimal subtotal;
    private Integer availableStock;
}
