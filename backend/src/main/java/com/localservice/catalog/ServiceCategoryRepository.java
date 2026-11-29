package com.localservice.catalog;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ServiceCategoryRepository extends JpaRepository<ServiceCategory, Long> {
    List<ServiceCategory> findByActiveTrueOrderByDisplayOrderAscNameAsc();
    Optional<ServiceCategory> findBySlug(String slug);
}
