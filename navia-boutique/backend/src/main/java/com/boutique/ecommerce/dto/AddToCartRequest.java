package com.boutique.ecommerce.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;
import java.util.UUID;

@Getter @Setter
public class AddToCartRequest {
    @NotNull
    private UUID productId;

    @NotNull @Min(1) @Max(50)
    private Integer quantity;

    /** Optional size chosen on the product page (e.g. "M", "38"). */
    @Size(max = 40)
    private String size;
}
