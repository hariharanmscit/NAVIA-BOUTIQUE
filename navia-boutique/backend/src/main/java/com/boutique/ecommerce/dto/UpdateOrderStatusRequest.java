package com.boutique.ecommerce.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter @Setter
public class UpdateOrderStatusRequest {
    @NotBlank
    private String status; // pending|paid|processing|shipped|delivered|cancelled
}
