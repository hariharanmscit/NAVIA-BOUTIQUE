package com.boutique.ecommerce.service;

import com.boutique.ecommerce.dto.ProductDto;
import com.boutique.ecommerce.dto.ProductFilter;
import com.boutique.ecommerce.dto.ProductUpsertRequest;
import com.boutique.ecommerce.entity.Category;
import com.boutique.ecommerce.entity.Product;
import com.boutique.ecommerce.exception.BadRequestException;
import com.boutique.ecommerce.exception.ResourceNotFoundException;
import com.boutique.ecommerce.repository.CartItemRepository;
import com.boutique.ecommerce.repository.CategoryRepository;
import com.boutique.ecommerce.repository.OrderItemRepository;
import com.boutique.ecommerce.repository.ProductRepository;
import com.boutique.ecommerce.util.Slugs;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final CartItemRepository cartItemRepository;
    private final OrderItemRepository orderItemRepository;

    /** Result of a delete request: products that were ordered before are archived instead. */
    public record DeleteResult(boolean deleted, boolean archived, String message) {}

    // readOnly transactions keep the persistence context open through
    // toDto()'s access to the lazy `category` association (open-in-view=false).
    @Transactional(readOnly = true)
    public Page<ProductDto> search(ProductFilter filter, Pageable pageable) {
        return productRepository.findAll(toSpec(filter), pageable).map(ProductService::toDto);
    }

    @Transactional(readOnly = true)
    public ProductDto getBySlug(String slug, boolean includeInactive) {
        Product product = productRepository.findBySlug(slug)
                .filter(p -> includeInactive || Boolean.TRUE.equals(p.getIsActive()))
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + slug));
        return toDto(product);
    }

    @Transactional(readOnly = true)
    public ProductDto getById(UUID id) {
        return toDto(find(id));
    }

    @Transactional(readOnly = true)
    public List<ProductDto> related(UUID id, int limit) {
        Product product = find(id);
        if (product.getCategory() == null) return List.of();
        return productRepository.findRelated(product.getCategory().getId(), id, PageRequest.of(0, limit))
                .stream().map(ProductService::toDto).toList();
    }

    @Transactional
    public ProductDto create(ProductUpsertRequest req) {
        Product product = new Product();
        apply(product, req);
        return toDto(productRepository.save(product));
    }

    @Transactional
    public ProductDto update(UUID id, ProductUpsertRequest req) {
        Product product = find(id);
        apply(product, req);
        return toDto(productRepository.save(product));
    }

    @Transactional
    public ProductDto setFlags(UUID id, Boolean active, Boolean featured) {
        Product product = find(id);
        if (active != null) product.setIsActive(active);
        if (featured != null) product.setIsFeatured(featured);
        return toDto(productRepository.save(product));
    }

    @Transactional
    public ProductDto adjustStock(UUID id, int stockQuantity) {
        if (stockQuantity < 0) throw new BadRequestException("Stock cannot be negative");
        Product product = find(id);
        product.setStockQuantity(stockQuantity);
        return toDto(productRepository.save(product));
    }

    /**
     * Products that appear in past orders cannot be hard-deleted without
     * breaking order history, so they are archived (made inactive) instead.
     */
    @Transactional
    public DeleteResult delete(UUID id) {
        Product product = find(id);
        cartItemRepository.deleteByProductId(id);
        if (orderItemRepository.existsByProductId(id)) {
            product.setIsActive(false);
            product.setIsFeatured(false);
            productRepository.save(product);
            return new DeleteResult(false, true,
                    "\"" + product.getName() + "\" has past orders, so it was archived (hidden from the shop) instead of deleted.");
        }
        productRepository.delete(product);
        return new DeleteResult(true, false, "\"" + product.getName() + "\" was deleted.");
    }

    // ------------------------------------------------------------------

    private Product find(UUID id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));
    }

    private void apply(Product product, ProductUpsertRequest req) {
        UUID currentId = product.getId();

        String slug = Slugs.isBlank(req.getSlug()) ? Slugs.slugify(req.getName()) : req.getSlug().trim();
        if (slug.isEmpty()) throw new BadRequestException("Please enter a product name using letters or numbers");
        slug = uniqueSlug(slug, currentId);

        String sku = Slugs.isBlank(req.getSku()) ? null : req.getSku().trim().toUpperCase(Locale.ROOT);
        if (sku != null) {
            boolean taken = currentId == null
                    ? productRepository.existsBySkuIgnoreCase(sku)
                    : productRepository.existsBySkuIgnoreCaseAndIdNot(sku, currentId);
            if (taken) throw new BadRequestException("SKU \"" + sku + "\" is already used by another product");
        }

        if (req.getOriginalPrice() != null && req.getOriginalPrice().signum() > 0
                && req.getOriginalPrice().compareTo(req.getPrice()) < 0) {
            throw new BadRequestException("MRP / original price must be greater than or equal to the selling price");
        }

        product.setName(req.getName().trim());
        product.setSlug(slug);
        product.setDescription(Slugs.trimToNull(req.getDescription()));
        product.setPrice(req.getPrice().setScale(2, RoundingMode.HALF_UP));
        product.setOriginalPrice(req.getOriginalPrice() == null || req.getOriginalPrice().signum() == 0
                ? null : req.getOriginalPrice().setScale(2, RoundingMode.HALF_UP));
        product.setStockQuantity(req.getStockQuantity());
        product.setImageUrl(Slugs.trimToNull(req.getImageUrl()));
        product.setGalleryUrls(joinList(req.getGalleryUrls(), "\n"));
        product.setSku(sku);
        product.setSizes(joinList(req.getSizes(), ","));
        product.setColor(Slugs.trimToNull(req.getColor()));
        product.setFabric(Slugs.trimToNull(req.getFabric()));
        product.setTags(joinList(req.getTags(), ","));
        product.setIsActive(req.getIsActive() == null || req.getIsActive());
        product.setIsFeatured(Boolean.TRUE.equals(req.getIsFeatured()));

        if (req.getCategoryId() != null) {
            Category category = categoryRepository.findById(req.getCategoryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Category not found"));
            product.setCategory(category);
        } else {
            product.setCategory(null);
        }
    }

    private String uniqueSlug(String base, UUID currentId) {
        String candidate = base;
        int n = 2;
        while (currentId == null ? productRepository.existsBySlug(candidate)
                : productRepository.existsBySlugAndIdNot(candidate, currentId)) {
            candidate = base + "-" + n++;
        }
        return candidate;
    }

    private static String joinList(List<String> values, String sep) {
        if (values == null) return null;
        String joined = String.join(sep, values.stream()
                .filter(Objects::nonNull).map(String::trim).filter(s -> !s.isEmpty()).distinct().toList());
        return joined.isEmpty() ? null : joined;
    }

    private static List<String> splitList(String value, String sepRegex) {
        if (value == null || value.isBlank()) return List.of();
        return Arrays.stream(value.split(sepRegex)).map(String::trim).filter(s -> !s.isEmpty()).toList();
    }

    static Specification<Product> toSpec(ProductFilter f) {
        return (root, query, cb) -> {
            List<Predicate> ps = new ArrayList<>();
            if (f.getActive() != null) ps.add(cb.equal(root.get("isActive"), f.getActive()));
            if (f.getCategoryId() != null) ps.add(cb.equal(root.get("category").get("id"), f.getCategoryId()));
            if (!Slugs.isBlank(f.getCategorySlug())) {
                Join<Object, Object> c = root.join("category", JoinType.INNER);
                ps.add(cb.equal(c.get("slug"), f.getCategorySlug().trim()));
            }
            if (!Slugs.isBlank(f.getQ())) {
                String like = "%" + f.getQ().trim().toLowerCase(Locale.ROOT) + "%";
                ps.add(cb.or(
                        cb.like(cb.lower(root.<String>get("name")), like),
                        cb.like(cb.lower(root.<String>get("description")), like),
                        cb.like(cb.lower(root.<String>get("sku")), like),
                        cb.like(cb.lower(root.<String>get("tags")), like),
                        cb.like(cb.lower(root.<String>get("color")), like),
                        cb.like(cb.lower(root.<String>get("fabric")), like)));
            }
            if (f.getMinPrice() != null) ps.add(cb.greaterThanOrEqualTo(root.<BigDecimal>get("price"), f.getMinPrice()));
            if (f.getMaxPrice() != null) ps.add(cb.lessThanOrEqualTo(root.<BigDecimal>get("price"), f.getMaxPrice()));
            if (Boolean.TRUE.equals(f.getInStock())) ps.add(cb.greaterThan(root.<Integer>get("stockQuantity"), 0));
            if (Boolean.TRUE.equals(f.getFeatured())) ps.add(cb.isTrue(root.<Boolean>get("isFeatured")));
            if (Boolean.TRUE.equals(f.getOnSale())) {
                ps.add(cb.isNotNull(root.get("originalPrice")));
                ps.add(cb.greaterThan(root.<BigDecimal>get("originalPrice"), root.<BigDecimal>get("price")));
            }
            if (f.getMaxStock() != null) ps.add(cb.lessThanOrEqualTo(root.<Integer>get("stockQuantity"), f.getMaxStock()));
            return cb.and(ps.toArray(new Predicate[0]));
        };
    }

    public static ProductDto toDto(Product p) {
        Integer discount = 0;
        if (p.getOriginalPrice() != null && p.getOriginalPrice().compareTo(p.getPrice()) > 0) {
            discount = p.getOriginalPrice().subtract(p.getPrice())
                    .multiply(BigDecimal.valueOf(100))
                    .divide(p.getOriginalPrice(), 0, RoundingMode.HALF_UP).intValue();
        }
        Category c = p.getCategory();
        return ProductDto.builder()
                .id(p.getId())
                .categoryId(c != null ? c.getId() : null)
                .categoryName(c != null ? c.getName() : null)
                .categorySlug(c != null ? c.getSlug() : null)
                .name(p.getName())
                .slug(p.getSlug())
                .description(p.getDescription())
                .price(p.getPrice())
                .originalPrice(p.getOriginalPrice())
                .discountPercent(discount)
                .stockQuantity(p.getStockQuantity())
                .imageUrl(p.getImageUrl())
                .galleryUrls(splitList(p.getGalleryUrls(), "\\R"))
                .sku(p.getSku())
                .sizes(splitList(p.getSizes(), ","))
                .color(p.getColor())
                .fabric(p.getFabric())
                .tags(splitList(p.getTags(), ","))
                .isActive(p.getIsActive())
                .isFeatured(Boolean.TRUE.equals(p.getIsFeatured()))
                .createdAt(p.getCreatedAt())
                .updatedAt(p.getUpdatedAt())
                .build();
    }
}
