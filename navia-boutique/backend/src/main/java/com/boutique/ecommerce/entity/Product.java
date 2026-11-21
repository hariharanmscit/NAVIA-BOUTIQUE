package com.boutique.ecommerce.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import lombok.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "products", indexes = {
        @Index(name = "idx_products_active", columnList = "is_active"),
        @Index(name = "idx_products_featured", columnList = "is_featured")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Product {

    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id")
    private Category category;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String slug;

    @Column(columnDefinition = "text")
    private String description;

    /** Selling price. */
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    /** Optional MRP / "compare at" price, shown struck-through when higher than price. */
    @Column(name = "original_price", precision = 10, scale = 2)
    private BigDecimal originalPrice;

    @Column(name = "stock_quantity", nullable = false)
    @Builder.Default
    private Integer stockQuantity = 0;

    @Column(name = "image_url", length = 1000)
    private String imageUrl;

    /** Extra images, newline separated. */
    @Column(name = "gallery_urls", columnDefinition = "text")
    private String galleryUrls;

    @Column(unique = true)
    private String sku;

    /** Comma separated, e.g. "S,M,L,XL" or "Free Size". */
    private String sizes;

    private String color;

    private String fabric;

    /** Comma separated free-form tags, e.g. "festive,handloom". */
    private String tags;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean isActive = true;

    @Column(name = "is_featured", nullable = false, columnDefinition = "boolean default false")
    @Builder.Default
    private Boolean isFeatured = false;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private OffsetDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private OffsetDateTime updatedAt;
}
