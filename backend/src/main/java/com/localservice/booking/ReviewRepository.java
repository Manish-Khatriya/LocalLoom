package com.localservice.booking;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    List<Review> findByServiceIdAndVisibleTrueOrderByCreatedAtDesc(Long serviceId);
    List<Review> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
    Optional<Review> findByBookingId(Long bookingId);
    Page<Review> findAllByOrderByCreatedAtDesc(Pageable pageable);
}
