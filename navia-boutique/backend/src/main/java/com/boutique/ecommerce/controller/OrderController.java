package com.boutique.ecommerce.controller;

import com.boutique.ecommerce.dto.CheckoutRequest;
import com.boutique.ecommerce.dto.OrderDto;
import com.boutique.ecommerce.dto.UpdateOrderStatusRequest;
import com.boutique.ecommerce.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @PostMapping("/api/orders/checkout")
    @ResponseStatus(HttpStatus.CREATED)
    public OrderDto checkout(@Valid @RequestBody CheckoutRequest req) {
        return orderService.checkout(CurrentUser.get().getUserId(), req);
    }

    @GetMapping("/api/orders")
    public Page<OrderDto> myOrders(Pageable pageable) {
        return orderService.listForUser(CurrentUser.get().getUserId(), pageable);
    }

    @GetMapping("/api/orders/{id}")
    public OrderDto getMyOrder(@PathVariable UUID id) {
        var principal = CurrentUser.get();
        if ("admin".equals(principal.getRole())) {
            return orderService.getAny(id);
        }
        return orderService.getForUser(principal.getUserId(), id);
    }

    @PostMapping("/api/orders/{id}/cancel")
    public OrderDto cancel(@PathVariable UUID id) {
        return orderService.cancelByCustomer(CurrentUser.get().getUserId(), id);
    }

    @GetMapping("/api/admin/orders")
    @PreAuthorize("hasRole('ADMIN')")
    public Page<OrderDto> allOrders(@RequestParam(required = false) String status, Pageable pageable) {
        return orderService.listAll(status, pageable);
    }

    @PutMapping("/api/admin/orders/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public OrderDto updateStatus(@PathVariable UUID id, @Valid @RequestBody UpdateOrderStatusRequest req) {
        return orderService.updateStatus(id, req.getStatus());
    }
}
