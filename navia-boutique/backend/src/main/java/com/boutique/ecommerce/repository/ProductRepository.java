package com.boutique.ecommerce.repository;

import com.boutique.ecommerce.entity.Product;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProductRepository extends JpaRepository<Product, UUID>, JpaSpecificationExecutor<Product> {

    Optional<Product> findBySlug(String slug);

    boolean existsBySlug(String slug);

    boolean existsBySlugAndIdNot(String slug, UUID id);

    boolean existsBySkuIgnoreCase(String sku);

    boolean existsBySkuIgnoreCaseAndIdNot(String sku, UUID id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Product p where p.id in :ids")
    List<Product> findAllForUpdate(@Param("ids") List<UUID> ids);

    long countByIsActiveTrue();

    long countByStockQuantityLessThanEqual(int threshold);

    long countByStockQuantity(int quantity);

    @Query("select p from Product p left join fetch p.category where p.stockQuantity <= :threshold order by p.stockQuantity asc")
    List<Product> findLowStock(@Param("threshold") int threshold, Pageable pageable);

    @Query("select p from Product p where p.isActive = true and p.id <> :id and p.category.id = :categoryId")
    List<Product> findRelated(@Param("categoryId") UUID categoryId, @Param("id") UUID id, Pageable pageable);

    @Query("select p.category.id, count(p) from Product p where p.isActive = true and p.category is not null group by p.category.id")
    List<Object[]> countActiveByCategory();

    @Modifying
    @Query("update Product p set p.category = null where p.category.id = :categoryId")
    int clearCategory(@Param("categoryId") UUID categoryId);
}
