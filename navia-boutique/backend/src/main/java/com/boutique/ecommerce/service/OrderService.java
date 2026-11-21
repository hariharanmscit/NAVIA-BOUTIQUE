package com.boutique.ecommerce.service;

import com.boutique.ecommerce.dto.*;
import com.boutique.ecommerce.entity.*;
import com.boutique.ecommerce.exception.BadRequestException;
import com.boutique.ecommerce.exception.InsufficientStockException;
import com.boutique.ecommerce.exception.ResourceNotFoundException;
import com.boutique.ecommerce.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;

/**
 * Checkout is executed as a single DB transaction. Product rows involved
 * are pessimistically locked (SELECT ... FOR UPDATE, via
 * ProductRepository#findAllForUpdate) in a stable (id-sorted) order
 * before any stock check or write, which prevents two concurrent
 * checkouts from both reading stale stock and overselling the last
 * unit of a product. An equivalent SQL version of this logic also
 * exists as the public.checkout() Postgres function
 * (the database transaction and row locks) to keep inventory consistent.
 * the database itself to own this invariant.
 */
@Service
@RequiredArgsConstructor
public class OrderService {

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final ProfileRepository profileRepository;

    public static final List<String> VALID_STATUSES =
            List.of("pending", "paid", "processing", "shipped", "delivered", "cancelled");

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public OrderDto checkout(UUID userId, CheckoutRequest req) {
        Cart cart = cartRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Cart not found"));

        List<CartItem> items = cartItemRepository.findByCartId(cart.getId());
        if (items.isEmpty()) {
            throw new BadRequestException("Your cart is empty");
        }

        // Lock every involved product row, in a stable order, before
        // checking stock -- this is what makes the check-then-decrement
        // below safe under concurrent checkouts.
        List<UUID> productIds = items.stream()
                .map(ci -> ci.getProduct().getId())
                .sorted()
                .distinct()
                .toList();
        List<Product> lockedProducts = productRepository.findAllForUpdate(productIds);
        var productsById = lockedProducts.stream()
                .collect(java.util.stream.Collectors.toMap(Product::getId, p -> p));

        BigDecimal total = BigDecimal.ZERO;
        for (CartItem ci : items) {
            Product product = productsById.get(ci.getProduct().getId());
            if (!Boolean.TRUE.equals(product.getIsActive())) {
                throw new BadRequestException("\"" + product.getName() + "\" is no longer available. Please remove it from your cart.");
            }
            if (product.getStockQuantity() < ci.getQuantity()) {
                throw new InsufficientStockException(
                        "Only " + product.getStockQuantity() + " unit(s) of \"" + product.getName() + "\" left in stock");
            }
            total = total.add(product.getPrice().multiply(BigDecimal.valueOf(ci.getQuantity())));
        }

        String paymentMethod = req.getPaymentMethod() == null || req.getPaymentMethod().isBlank()
                ? "cod" : req.getPaymentMethod().trim().toLowerCase();
        if (!List.of("cod", "upi", "card").contains(paymentMethod)) {
            throw new BadRequestException("Unsupported payment method: " + paymentMethod);
        }

        Order order = Order.builder()
                .userId(userId)
                .status("cod".equals(paymentMethod) ? "pending" : "paid")
                .totalAmount(total)
                .shippingAddress(req.getShippingAddress())
                .paymentMethod(paymentMethod)
                .build();
        order = orderRepository.save(order);

        for (CartItem ci : items) {
            Product product = productsById.get(ci.getProduct().getId());

            OrderItem orderItem = OrderItem.builder()
                    .order(order)
                    .product(product)
                    .productName(product.getName())
                    .unitPrice(product.getPrice())
                    .quantity(ci.getQuantity())
                    .selectedSize(ci.getSelectedSize())
                    .subtotal(product.getPrice().multiply(BigDecimal.valueOf(ci.getQuantity())))
                    .build();
            orderItemRepository.save(orderItem);

            product.setStockQuantity(product.getStockQuantity() - ci.getQuantity());
            productRepository.save(product);
        }

        cartItemRepository.deleteByCartId(cart.getId());

        return toDto(order, orderItemRepository.findByOrderId(order.getId()), null);
    }

    @Transactional(readOnly = true)
    public Page<OrderDto> listForUser(UUID userId, Pageable pageable) {
        return orderRepository.findByUserId(userId, sorted(pageable))
                .map(o -> toDto(o, orderItemRepository.findByOrderId(o.getId()), null));
    }

    @Transactional(readOnly = true)
    public Page<OrderDto> listAll(String status, Pageable pageable) {
        Page<Order> page = (status == null || status.isBlank())
                ? orderRepository.findAll(sorted(pageable))
                : orderRepository.findByStatus(status.trim(), sorted(pageable));
        Map<UUID, Profile> customers = new HashMap<>();
        profileRepository.findAllById(page.getContent().stream().map(Order::getUserId).distinct().toList())
                .forEach(p -> customers.put(p.getId(), p));
        return page.map(o -> toDto(o, orderItemRepository.findByOrderId(o.getId()), customers.get(o.getUserId())));
    }

    @Transactional(readOnly = true)
    public List<OrderDto> recent(int limit) {
        return listAll(null, PageRequest.of(0, limit)).getContent();
    }

    @Transactional(readOnly = true)
    public OrderDto getForUser(UUID userId, UUID orderId) {
        Order order = orderRepository.findById(orderId)
                .filter(o -> o.getUserId().equals(userId))
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        return toDto(order, orderItemRepository.findByOrderId(order.getId()), null);
    }

    @Transactional(readOnly = true)
    public OrderDto getAny(UUID orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        return toDto(order, orderItemRepository.findByOrderId(order.getId()),
                profileRepository.findById(order.getUserId()).orElse(null));
    }

    @Transactional
    public OrderDto updateStatus(UUID orderId, String status) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        if (!VALID_STATUSES.contains(status)) {
            throw new BadRequestException("Invalid status: " + status);
        }
        if ("cancelled".equals(order.getStatus()) && !"cancelled".equals(status)) {
            throw new BadRequestException("A cancelled order cannot be reopened");
        }
        if ("cancelled".equals(status) && !"cancelled".equals(order.getStatus())) {
            restock(order);
        }
        order.setStatus(status);
        orderRepository.save(order);
        return getAny(order.getId());
    }

    /** Customers may cancel their own order until it has shipped. Stock is returned. */
    @Transactional
    public OrderDto cancelByCustomer(UUID userId, UUID orderId) {
        Order order = orderRepository.findById(orderId)
                .filter(o -> o.getUserId().equals(userId))
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        if (!List.of("pending", "paid", "processing").contains(order.getStatus())) {
            throw new BadRequestException("This order can no longer be cancelled (status: " + order.getStatus() + ")");
        }
        restock(order);
        order.setStatus("cancelled");
        orderRepository.save(order);
        return toDto(order, orderItemRepository.findByOrderId(order.getId()), null);
    }

    private void restock(Order order) {
        List<OrderItem> items = orderItemRepository.findByOrderId(order.getId());
        List<UUID> ids = items.stream().map(oi -> oi.getProduct().getId()).sorted().distinct().toList();
        Map<UUID, Product> locked = new HashMap<>();
        productRepository.findAllForUpdate(ids).forEach(p -> locked.put(p.getId(), p));
        for (OrderItem oi : items) {
            Product p = locked.get(oi.getProduct().getId());
            if (p != null) p.setStockQuantity(p.getStockQuantity() + oi.getQuantity());
        }
        productRepository.saveAll(locked.values());
    }

    private static Pageable sorted(Pageable pageable) {
        if (pageable.getSort().isSorted()) return pageable;
        return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), Sort.by(Sort.Direction.DESC, "createdAt"));
    }

    private OrderDto toDto(Order order, List<OrderItem> items, Profile customer) {
        List<OrderItemDto> itemDtos = items.stream()
                .sorted(Comparator.comparing(OrderItem::getCreatedAt, Comparator.nullsLast(Comparator.naturalOrder())))
                .map(oi -> {
                    Product p = oi.getProduct();
                    return OrderItemDto.builder()
                            .productId(p.getId())
                            .productName(oi.getProductName())
                            .productSlug(p.getSlug())
                            .productImageUrl(p.getImageUrl())
                            .unitPrice(oi.getUnitPrice())
                            .quantity(oi.getQuantity())
                            .size(oi.getSelectedSize())
                            .subtotal(oi.getSubtotal())
                            .build();
                })
                .toList();

        return OrderDto.builder()
                .id(order.getId())
                .userId(order.getUserId())
                .customerName(customer != null ? customer.getFullName() : null)
                .customerEmail(customer != null ? customer.getEmail() : null)
                .status(order.getStatus())
                .totalAmount(order.getTotalAmount())
                .shippingAddress(order.getShippingAddress())
                .paymentMethod(order.getPaymentMethod())
                .createdAt(order.getCreatedAt())
                .updatedAt(order.getUpdatedAt())
                .itemCount(itemDtos.stream().mapToInt(OrderItemDto::getQuantity).sum())
                .items(itemDtos)
                .build();
    }
}
