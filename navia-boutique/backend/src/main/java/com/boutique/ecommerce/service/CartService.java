package com.boutique.ecommerce.service;

import com.boutique.ecommerce.dto.AddToCartRequest;
import com.boutique.ecommerce.dto.CartDto;
import com.boutique.ecommerce.dto.CartItemDto;
import com.boutique.ecommerce.entity.Cart;
import com.boutique.ecommerce.entity.CartItem;
import com.boutique.ecommerce.entity.Product;
import com.boutique.ecommerce.exception.BadRequestException;
import com.boutique.ecommerce.exception.InsufficientStockException;
import com.boutique.ecommerce.exception.ResourceNotFoundException;
import com.boutique.ecommerce.repository.CartItemRepository;
import com.boutique.ecommerce.repository.CartRepository;
import com.boutique.ecommerce.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CartService {

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;

    @Transactional
    public CartDto getCart(UUID userId) {
        Cart cart = getOrCreateCart(userId);
        return toDto(cartItemRepository.findByCartId(cart.getId()));
    }

    @Transactional
    public CartDto addItem(UUID userId, AddToCartRequest req) {
        Cart cart = getOrCreateCart(userId);

        Product product = productRepository.findById(req.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        if (!Boolean.TRUE.equals(product.getIsActive())) {
            throw new BadRequestException("Product is not available");
        }

        CartItem item = cartItemRepository.findByCartIdAndProductId(cart.getId(), product.getId())
                .orElse(null);

        int requestedQty = (item != null ? item.getQuantity() : 0) + req.getQuantity();
        if (requestedQty > product.getStockQuantity()) {
            throw new InsufficientStockException("Only " + product.getStockQuantity() + " unit(s) of \"" + product.getName() + "\" in stock");
        }

        String size = req.getSize() == null || req.getSize().isBlank() ? null : req.getSize().trim();
        if (size != null && product.getSizes() != null && !product.getSizes().isBlank()
                && java.util.Arrays.stream(product.getSizes().split(",")).map(String::trim).noneMatch(size::equals)) {
            throw new BadRequestException("Size " + size + " is not available for this product");
        }
        if (item == null) {
            item = CartItem.builder().cart(cart).product(product).quantity(req.getQuantity()).selectedSize(size).build();
        } else {
            item.setQuantity(requestedQty);
            if (size != null) item.setSelectedSize(size);
        }
        cartItemRepository.save(item);

        return toDto(cartItemRepository.findByCartId(cart.getId()));
    }

    @Transactional
    public CartDto updateItemQuantity(UUID userId, UUID itemId, int quantity) {
        Cart cart = getOrCreateCart(userId);
        CartItem item = cartItemRepository.findById(itemId)
                .filter(ci -> ci.getCart().getId().equals(cart.getId()))
                .orElseThrow(() -> new ResourceNotFoundException("Cart item not found"));

        if (quantity < 1) {
            throw new BadRequestException("Quantity must be at least 1");
        }
        if (quantity > item.getProduct().getStockQuantity()) {
            throw new InsufficientStockException("Only " + item.getProduct().getStockQuantity() + " unit(s) in stock");
        }

        item.setQuantity(quantity);
        cartItemRepository.save(item);
        return toDto(cartItemRepository.findByCartId(cart.getId()));
    }

    @Transactional
    public CartDto removeItem(UUID userId, UUID itemId) {
        Cart cart = getOrCreateCart(userId);
        CartItem item = cartItemRepository.findById(itemId)
                .filter(ci -> ci.getCart().getId().equals(cart.getId()))
                .orElseThrow(() -> new ResourceNotFoundException("Cart item not found"));

        cartItemRepository.delete(item);
        return toDto(cartItemRepository.findByCartId(cart.getId()));
    }

    @Transactional
    public Cart getOrCreateCart(UUID userId) {
        return cartRepository.findByUserId(userId)
                .orElseGet(() -> cartRepository.save(Cart.builder().userId(userId).build()));
    }

    private CartDto toDto(List<CartItem> items) {
        List<CartItemDto> itemDtos = items.stream().map(ci -> {
            Product p = ci.getProduct();
            return CartItemDto.builder()
                    .id(ci.getId())
                    .productId(p.getId())
                    .productName(p.getName())
                    .productSlug(p.getSlug())
                    .productImageUrl(p.getImageUrl())
                    .categoryName(p.getCategory() != null ? p.getCategory().getName() : null)
                    .unitPrice(p.getPrice())
                    .originalPrice(p.getOriginalPrice())
                    .quantity(ci.getQuantity())
                    .size(ci.getSelectedSize())
                    .subtotal(p.getPrice().multiply(BigDecimal.valueOf(ci.getQuantity())))
                    .availableStock(p.getStockQuantity())
                    .build();
        }).toList();

        BigDecimal total = itemDtos.stream()
                .map(CartItemDto::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal savings = itemDtos.stream()
                .filter(i -> i.getOriginalPrice() != null && i.getOriginalPrice().compareTo(i.getUnitPrice()) > 0)
                .map(i -> i.getOriginalPrice().subtract(i.getUnitPrice()).multiply(BigDecimal.valueOf(i.getQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        int count = itemDtos.stream().mapToInt(CartItemDto::getQuantity).sum();

        return CartDto.builder().items(itemDtos).total(total).savings(savings).itemCount(count).build();
    }
}
