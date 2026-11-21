package com.boutique.ecommerce.security;

import lombok.AllArgsConstructor;
import lombok.Getter;
import java.util.UUID;

@Getter
@AllArgsConstructor
public class LocalUserPrincipal {
    private final UUID userId;
    private final String email;
    private final String role;
}
