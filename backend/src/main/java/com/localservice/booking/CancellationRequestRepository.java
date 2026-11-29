package com.localservice.booking;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CancellationRequestRepository extends JpaRepository<CancellationRequest, Long> {
    Optional<CancellationRequest> findByBookingId(Long bookingId);
}
