package com.boutique.ecommerce.controller;

import com.boutique.ecommerce.security.LocalUserPrincipal;
import org.springframework.security.core.context.SecurityContextHolder;

final class CurrentUser {
    private CurrentUser() {}
    static LocalUserPrincipal get() {
        Object principal = SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        if (principal instanceof LocalUserPrincipal p) return p;
        throw new IllegalStateException("No authenticated user in context");
    }
}
