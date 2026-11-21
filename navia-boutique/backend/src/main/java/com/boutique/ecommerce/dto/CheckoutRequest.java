package com.boutique.ecommerce.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter @Setter
public class CheckoutRequest {
    @NotBlank
    private String shippingAddress;

    private String paymentMethod = "cod";
}
