package com.boutique.ecommerce.dto;

import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.Setter;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Getter @Setter
public class ProductUpsertRequest {
    private UUID categoryId;

    @NotBlank @Size(max = 200)
    private String name;

    /** Optional: generated from the name when blank. */
    @Size(max = 220)
    @Pattern(regexp = "^$|^[a-z0-9]+(?:-[a-z0-9]+)*$", message = "may contain only lowercase letters, numbers and hyphens")
    private String slug;

    @Size(max = 5000)
    private String description;

    @NotNull @DecimalMin(value = "0.0", inclusive = true)
    private BigDecimal price;

    @DecimalMin(value = "0.0", inclusive = true)
    private BigDecimal originalPrice;

    @NotNull @Min(0)
    private Integer stockQuantity;

    @Size(max = 1000)
    private String imageUrl;
    private List<String> galleryUrls;

    @Size(max = 64)
    private String sku;
    private List<String> sizes;
    @Size(max = 80)
    private String color;
    @Size(max = 120)
    private String fabric;
    private List<String> tags;

    private Boolean isActive = true;
    private Boolean isFeatured = false;
}
