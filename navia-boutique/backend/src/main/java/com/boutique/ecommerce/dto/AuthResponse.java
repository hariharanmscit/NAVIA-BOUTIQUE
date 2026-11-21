package com.boutique.ecommerce.dto;
import lombok.AllArgsConstructor;
import lombok.Getter;
@Getter @AllArgsConstructor
public class AuthResponse {
    private String token;
    private ProfileDto profile;
}
