package com.localservice.payment;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RefundRepository extends JpaRepository<Refund, Long> {
    List<Refund> findByBookingIdOrderByCreatedAtDesc(Long bookingId);
    Page<Refund> findAllByOrderByCreatedAtDesc(Pageable pageable);
    long countByStatus(String status);
}
