package com.boutique.ecommerce.service;

import com.boutique.ecommerce.dto.CategoryDto;
import com.boutique.ecommerce.entity.Category;
import com.boutique.ecommerce.exception.BadRequestException;
import com.boutique.ecommerce.exception.ResourceNotFoundException;
import com.boutique.ecommerce.repository.CategoryRepository;
import com.boutique.ecommerce.repository.ProductRepository;
import com.boutique.ecommerce.util.Slugs;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;

    @Transactional(readOnly = true)
    public List<CategoryDto> listAll() {
        Map<UUID, Long> counts = new HashMap<>();
        for (Object[] row : productRepository.countActiveByCategory()) {
            counts.put((UUID) row[0], (Long) row[1]);
        }
        return categoryRepository.findAllByOrderByDisplayOrderAscNameAsc().stream()
                .map(c -> toDto(c, counts.getOrDefault(c.getId(), 0L)))
                .toList();
    }

    @Transactional
    public CategoryDto create(CategoryDto dto) {
        Category category = new Category();
        apply(category, dto);
        return toDto(categoryRepository.save(category), 0L);
    }

    @Transactional
    public CategoryDto update(UUID id, CategoryDto dto) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));
        apply(category, dto);
        return toDto(categoryRepository.save(category), null);
    }

    /** Products in a deleted category are kept and simply become uncategorised. */
    @Transactional
    public void delete(UUID id) {
        if (!categoryRepository.existsById(id)) {
            throw new ResourceNotFoundException("Category not found");
        }
        productRepository.clearCategory(id);
        categoryRepository.deleteById(id);
    }

    private void apply(Category c, CategoryDto dto) {
        if (dto.getName() == null || dto.getName().isBlank()) throw new BadRequestException("Category name is required");
        String name = dto.getName().trim();
        String slug = Slugs.isBlank(dto.getSlug()) ? Slugs.slugify(name) : Slugs.slugify(dto.getSlug());
        if (slug.isEmpty()) throw new BadRequestException("Please use letters or numbers in the category name");
        UUID id = c.getId();
        if (id == null ? categoryRepository.existsByNameIgnoreCase(name) : categoryRepository.existsByNameIgnoreCaseAndIdNot(name, id))
            throw new BadRequestException("A category named \"" + name + "\" already exists");
        if (id == null ? categoryRepository.existsBySlug(slug) : categoryRepository.existsBySlugAndIdNot(slug, id))
            throw new BadRequestException("Category slug \"" + slug + "\" is already used");
        c.setName(name);
        c.setSlug(slug);
        c.setDescription(Slugs.trimToNull(dto.getDescription()));
        c.setImageUrl(Slugs.trimToNull(dto.getImageUrl()));
        c.setDisplayOrder(dto.getDisplayOrder() == null ? 0 : dto.getDisplayOrder());
    }

    public static CategoryDto toDto(Category c, Long count) {
        return CategoryDto.builder()
                .id(c.getId())
                .name(c.getName())
                .slug(c.getSlug())
                .description(c.getDescription())
                .imageUrl(c.getImageUrl())
                .displayOrder(c.getDisplayOrder())
                .productCount(count)
                .build();
    }
}
