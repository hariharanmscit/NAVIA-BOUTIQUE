package com.boutique.ecommerce.service;

import com.boutique.ecommerce.dto.CheckoutRequest;
import com.boutique.ecommerce.entity.*;
import com.boutique.ecommerce.exception.InsufficientStockException;
import com.boutique.ecommerce.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock private CartRepository cartRepository;
    @Mock private CartItemRepository cartItemRepository;
    @Mock private ProductRepository productRepository;
    @Mock private OrderRepository orderRepository;
    @Mock private OrderItemRepository orderItemRepository;
    @Mock private ProfileRepository profileRepository;

    @InjectMocks
    private OrderService orderService;

    private UUID userId;
    private Cart cart;
    private Product product;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
        cart = Cart.builder().id(UUID.randomUUID()).userId(userId).build();
        product = Product.builder()
                .id(UUID.randomUUID())
                .name("Kanjivaram Silk Saree")
                .price(new BigDecimal("4999.00"))
                .stockQuantity(2)
                .isActive(true)
                .build();
    }

    @Test
    void checkoutFailsWhenRequestedQuantityExceedsStock() {
        CartItem item = CartItem.builder().id(UUID.randomUUID()).cart(cart).product(product).quantity(5).build();

        when(cartRepository.findByUserId(userId)).thenReturn(Optional.of(cart));
        when(cartItemRepository.findByCartId(cart.getId())).thenReturn(List.of(item));
        when(productRepository.findAllForUpdate(any())).thenReturn(List.of(product));

        CheckoutRequest req = new CheckoutRequest();
        req.setShippingAddress("123 Main St");

        assertThrows(InsufficientStockException.class, () -> orderService.checkout(userId, req));
        verify(orderRepository, never()).save(any());
    }

    @Test
    void checkoutSucceedsAndDecrementsStockWhenQuantityAvailable() {
        CartItem item = CartItem.builder().id(UUID.randomUUID()).cart(cart).product(product).quantity(2).build();
        Order savedOrder = Order.builder().id(UUID.randomUUID()).userId(userId).build();

        when(cartRepository.findByUserId(userId)).thenReturn(Optional.of(cart));
        when(cartItemRepository.findByCartId(cart.getId())).thenReturn(List.of(item));
        when(productRepository.findAllForUpdate(any())).thenReturn(List.of(product));
        when(orderRepository.save(any())).thenReturn(savedOrder);
        when(orderItemRepository.findByOrderId(any())).thenReturn(List.of());

        CheckoutRequest req = new CheckoutRequest();
        req.setShippingAddress("123 Main St");

        orderService.checkout(userId, req);

        verify(productRepository).save(argThat(p -> p.getStockQuantity() == 0));
        verify(cartItemRepository).deleteByCartId(cart.getId());
    }
}
