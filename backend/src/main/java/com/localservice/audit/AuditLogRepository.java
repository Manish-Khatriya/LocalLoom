package com.localservice.audit;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
    @Query("SELECT a FROM AuditLog a WHERE (:q IS NULL OR LOWER(COALESCE(a.actorEmail, '')) LIKE LOWER(CONCAT('%', :q, '%')) " +
           "OR LOWER(a.action) LIKE LOWER(CONCAT('%', :q, '%')) " +
           "OR LOWER(a.entityType) LIKE LOWER(CONCAT('%', :q, '%')) " +
           "OR LOWER(COALESCE(a.details, '')) LIKE LOWER(CONCAT('%', :q, '%')))")
    Page<AuditLog> search(@Param("q") String q, Pageable pageable);
}
