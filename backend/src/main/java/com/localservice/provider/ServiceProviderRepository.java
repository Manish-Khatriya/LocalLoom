package com.localservice.provider;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ServiceProviderRepository extends JpaRepository<ServiceProvider, Long> {
    Optional<ServiceProvider> findByEmailIgnoreCase(String email);
    Optional<ServiceProvider> findByUserId(Long userId);
    List<ServiceProvider> findByAvailableTrueAndVerifiedTrue();

    @Query("SELECT DISTINCT p FROM ServiceProvider p LEFT JOIN p.categories c " +
           "WHERE (:categoryId IS NULL OR c.id = :categoryId) " +
           "AND (:q IS NULL OR LOWER(p.fullName) LIKE LOWER(CONCAT('%', :q, '%')) " +
           "OR LOWER(p.email) LIKE LOWER(CONCAT('%', :q, '%')) " +
           "OR LOWER(p.city) LIKE LOWER(CONCAT('%', :q, '%')))")
    Page<ServiceProvider> search(@Param("categoryId") Long categoryId, @Param("q") String q, Pageable pageable);
}
