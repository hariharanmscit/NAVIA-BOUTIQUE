package com.boutique.ecommerce.repository;

import com.boutique.ecommerce.entity.Order;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public interface OrderRepository extends JpaRepository<Order, UUID> {
    Page<Order> findByUserId(UUID userId, Pageable pageable);

    Page<Order> findByStatus(String status, Pageable pageable);

    @Query("select coalesce(sum(o.totalAmount), 0) from Order o where o.status <> 'cancelled'")
    BigDecimal sumRevenue();

    @Query("select count(o) from Order o where o.status <> 'cancelled'")
    long countNonCancelled();

    @Query("select o.status, count(o) from Order o group by o.status")
    List<Object[]> countByStatus();
}
