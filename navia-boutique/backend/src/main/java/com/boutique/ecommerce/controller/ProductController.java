package com.boutique.ecommerce.controller;

import com.boutique.ecommerce.dto.ProductDto;
import com.boutique.ecommerce.dto.ProductFilter;
import com.boutique.ecommerce.dto.ProductUpsertRequest;
import com.boutique.ecommerce.service.ProductService;
import com.boutique.ecommerce.service.StorageService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;
    private final StorageService storageService;

    /**
     * Public catalogue (active products only).
     * Example: /api/products?category=sarees&minPrice=1000&maxPrice=5000&inStock=true&sort=price,asc&page=0&size=12
     */
    @GetMapping
    public Page<ProductDto> list(@RequestParam(required = false) UUID categoryId,
                                 @RequestParam(required = false) String category,
                                 @RequestParam(required = false) String q,
                                 @RequestParam(required = false) BigDecimal minPrice,
                                 @RequestParam(required = false) BigDecimal maxPrice,
                                 @RequestParam(required = false) Boolean inStock,
                                 @RequestParam(required = false) Boolean featured,
                                 @RequestParam(required = false) Boolean onSale,
                                 @PageableDefault(size = 12, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        ProductFilter filter = ProductFilter.builder()
                .categoryId(categoryId).categorySlug(category).q(q)
                .minPrice(minPrice).maxPrice(maxPrice)
                .inStock(inStock).featured(featured).onSale(onSale)
                .active(true)
                .build();
        return productService.search(filter, pageable);
    }

    @GetMapping("/slug/{slug}")
    public ProductDto getBySlug(@PathVariable String slug) {
        return productService.getBySlug(slug, false);
    }

    @GetMapping("/{id}")
    public ProductDto getById(@PathVariable UUID id) {
        return productService.getById(id);
    }

    @GetMapping("/{id}/related")
    public List<ProductDto> related(@PathVariable UUID id, @RequestParam(defaultValue = "4") int limit) {
        return productService.related(id, Math.min(Math.max(limit, 1), 12));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public ProductDto create(@Valid @RequestBody ProductUpsertRequest req) {
        return productService.create(req);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ProductDto update(@PathVariable UUID id, @Valid @RequestBody ProductUpsertRequest req) {
        return productService.update(id, req);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ProductService.DeleteResult delete(@PathVariable UUID id) {
        return productService.delete(id);
    }

    @PostMapping(value = "/upload-image", consumes = "multipart/form-data")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, String> uploadImage(@RequestParam("file") MultipartFile file) {
        return Map.of("imageUrl", storageService.uploadProductImage(file));
    }
}
