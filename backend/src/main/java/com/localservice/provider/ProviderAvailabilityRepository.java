package com.localservice.provider;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ProviderAvailabilityRepository extends JpaRepository<ProviderAvailability, Long> {
    List<ProviderAvailability> findByProviderIdAndAvailableDateGreaterThanEqualOrderByAvailableDateAsc(Long providerId, LocalDate fromDate);
    Optional<ProviderAvailability> findByProviderIdAndAvailableDateAndTimeSlot(Long providerId, LocalDate date, String timeSlot);
    boolean existsByProviderIdAndAvailableDateAndTimeSlotAndBookedTrue(Long providerId, LocalDate date, String timeSlot);
}
