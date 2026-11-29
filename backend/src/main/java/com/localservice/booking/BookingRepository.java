package com.localservice.booking;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {
    Optional<Booking> findByBookingCode(String bookingCode);
    Optional<Booking> findByIdAndCustomerId(Long id, Long customerId);
    Optional<Booking> findByBookingCodeAndCustomerId(String bookingCode, Long customerId);
    List<Booking> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
    Page<Booking> findByCustomerIdOrderByCreatedAtDesc(Long customerId, Pageable pageable);
    List<Booking> findByProviderIdOrderByAppointmentDateDesc(Long providerId);

    boolean existsByCustomerIdAndServiceIdAndAppointmentDateAndTimeSlotAndStatusIn(
            Long customerId, Long serviceId, LocalDate date, String timeSlot, Collection<BookingStatus> statuses);

    boolean existsByProviderIdAndAppointmentDateAndTimeSlotAndStatusIn(
            Long providerId, LocalDate date, String timeSlot, Collection<BookingStatus> statuses);

    long countByStatus(BookingStatus status);
    long countByCustomerId(Long customerId);
    long countByCustomerIdAndStatus(Long customerId, BookingStatus status);

    @Query("SELECT COALESCE(SUM(b.totalAmount), 0) FROM Booking b WHERE b.status IN :statuses")
    BigDecimal sumTotalAmountByStatusIn(@Param("statuses") Collection<BookingStatus> statuses);

    @Query("SELECT b FROM Booking b WHERE (:status IS NULL OR b.status = :status) " +
           "AND (:fromDate IS NULL OR b.appointmentDate >= :fromDate) " +
           "AND (:toDate IS NULL OR b.appointmentDate <= :toDate) " +
           "AND (:q IS NULL OR LOWER(b.bookingCode) LIKE LOWER(CONCAT('%', :q, '%')) " +
           "OR LOWER(b.customer.fullName) LIKE LOWER(CONCAT('%', :q, '%')) " +
           "OR LOWER(b.customer.email) LIKE LOWER(CONCAT('%', :q, '%')) " +
           "OR LOWER(b.service.name) LIKE LOWER(CONCAT('%', :q, '%')))")
    Page<Booking> searchAdmin(
            @Param("status") BookingStatus status,
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            @Param("q") String q,
            Pageable pageable);

    @Query("SELECT b.service.category.name, COUNT(b) FROM Booking b GROUP BY b.service.category.name ORDER BY COUNT(b) DESC")
    List<Object[]> countByCategory();

    @Query("SELECT b.service.name, COUNT(b), COALESCE(SUM(b.totalAmount), 0) FROM Booking b GROUP BY b.service.name ORDER BY COUNT(b) DESC")
    List<Object[]> popularServices(Pageable pageable);
}
