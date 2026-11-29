package com.localservice.catalog;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ServiceItemRepository extends JpaRepository<ServiceItem, Long> {
    Optional<ServiceItem> findBySlug(String slug);
    List<ServiceItem> findByActiveTrueAndPopularTrueOrderByReviewCountDesc();

    @Query("SELECT s FROM ServiceItem s WHERE (:activeOnly = false OR s.active = true) " +
           "AND (:categoryId IS NULL OR s.category.id = :categoryId) " +
           "AND (:categorySlug IS NULL OR s.category.slug = :categorySlug) " +
           "AND (:q IS NULL OR LOWER(s.name) LIKE LOWER(CONCAT('%', :q, '%')) " +
           "OR LOWER(COALESCE(s.shortDescription, '')) LIKE LOWER(CONCAT('%', :q, '%')) " +
           "OR LOWER(s.category.name) LIKE LOWER(CONCAT('%', :q, '%')))")
    Page<ServiceItem> search(
            @Param("activeOnly") boolean activeOnly,
            @Param("categoryId") Long categoryId,
            @Param("categorySlug") String categorySlug,
            @Param("q") String q,
            Pageable pageable);
}
