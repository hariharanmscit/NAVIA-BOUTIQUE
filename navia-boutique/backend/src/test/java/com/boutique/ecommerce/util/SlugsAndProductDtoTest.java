package com.boutique.ecommerce.util;

import com.boutique.ecommerce.dto.ProductDto;
import com.boutique.ecommerce.entity.Product;
import com.boutique.ecommerce.service.ProductService;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class SlugsAndProductDtoTest {

    @Test
    void slugifyNormalisesNames() {
        assertEquals("kanjivaram-silk-saree-maroon-gold", Slugs.slugify("Kanjivaram Silk Saree - Maroon & Gold"));
        assertEquals("cafe-creme", Slugs.slugify("  Café   Crème!! "));
        assertEquals("", Slugs.slugify("***"));
    }

    @Test
    void productDtoComputesDiscountAndSplitsLists() {
        Product p = Product.builder().id(UUID.randomUUID()).name("Kurti").slug("kurti")
                .price(new BigDecimal("1299.00")).originalPrice(new BigDecimal("1699.00"))
                .stockQuantity(3).sizes("S, M ,L").tags("cotton,daily").galleryUrls("/a.svg\n/b.svg")
                .isActive(true).isFeatured(true).build();
        ProductDto dto = ProductService.toDto(p);
        assertEquals(24, dto.getDiscountPercent());
        assertEquals(List.of("S", "M", "L"), dto.getSizes());
        assertEquals(List.of("cotton", "daily"), dto.getTags());
        assertEquals(2, dto.getGalleryUrls().size());
        assertTrue(dto.getIsFeatured());
    }

    @Test
    void noDiscountWithoutHigherMrp() {
        Product p = Product.builder().name("Bag").slug("bag").price(new BigDecimal("999")).stockQuantity(1).build();
        assertEquals(0, ProductService.toDto(p).getDiscountPercent());
        assertTrue(ProductService.toDto(p).getSizes().isEmpty());
    }
}
