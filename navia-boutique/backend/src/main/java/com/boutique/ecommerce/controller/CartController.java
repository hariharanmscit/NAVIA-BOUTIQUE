package com.boutique.ecommerce.controller;

import com.boutique.ecommerce.dto.AddToCartRequest;
import com.boutique.ecommerce.dto.CartDto;
import com.boutique.ecommerce.dto.UpdateCartItemRequest;
import com.boutique.ecommerce.service.CartService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/cart")
@RequiredArgsConstructor
public class CartController {

    private final CartService cartService;

    @GetMapping
    public CartDto getCart() {
        return cartService.getCart(CurrentUser.get().getUserId());
    }

    @PostMapping("/items")
    @ResponseStatus(HttpStatus.CREATED)
    public CartDto addItem(@Valid @RequestBody AddToCartRequest req) {
        return cartService.addItem(CurrentUser.get().getUserId(), req);
    }

    @PutMapping("/items/{itemId}")
    public CartDto updateItem(@PathVariable UUID itemId, @Valid @RequestBody UpdateCartItemRequest req) {
        return cartService.updateItemQuantity(CurrentUser.get().getUserId(), itemId, req.getQuantity());
    }

    @DeleteMapping("/items/{itemId}")
    public CartDto removeItem(@PathVariable UUID itemId) {
        return cartService.removeItem(CurrentUser.get().getUserId(), itemId);
    }
}
