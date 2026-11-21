package com.boutique.ecommerce.dto;

import lombok.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ProductDto {
    private UUID id;
    private UUID categoryId;
    private String categoryName;
    private String categorySlug;
    private String name;
    private String slug;
    private String description;
    private BigDecimal price;
    private BigDecimal originalPrice;
    /** Whole-number discount percentage derived from originalPrice, 0 when none. */
    private Integer discountPercent;
    private Integer stockQuantity;
    private String imageUrl;
    private List<String> galleryUrls;
    private String sku;
    private List<String> sizes;
    private String color;
    private String fabric;
    private List<String> tags;
    private Boolean isActive;
    private Boolean isFeatured;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;
}
