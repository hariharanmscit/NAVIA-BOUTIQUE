package com.boutique.ecommerce.dto;

import lombok.*;
import java.math.BigDecimal;
import java.util.List;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CartDto {
    private List<CartItemDto> items;
    private BigDecimal total;
    /** Total units in the cart. */
    private Integer itemCount;
    /** Sum of (originalPrice - price) * qty for discounted items. */
    private BigDecimal savings;
}
