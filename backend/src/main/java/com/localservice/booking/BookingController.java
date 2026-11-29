package com.localservice.booking;

import com.localservice.common.ApiResponse;
import com.localservice.common.PageResponse;
import com.localservice.exception.ApiException;
import com.localservice.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;
    private final ReviewRepository reviewRepository;
    private final BookingRepository bookingRepository;

    // ===================== CUSTOMER BOOKINGS =====================

    @PostMapping("/bookings")
    public ApiResponse<Map<String, Object>> createBooking(@RequestBody BookingService.CreateBookingRequest req,
                                                          @AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok("Booking created", bookingService.createBooking(user.getId(), req));
    }

    @GetMapping("/bookings")
    public ApiResponse<List<Map<String, Object>>> myBookings(@AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok(bookingService.getCustomerBookings(user.getId()));
    }

    @GetMapping("/bookings/dashboard")
    public ApiResponse<Map<String, Object>> customerDashboard(@AuthenticationPrincipal CustomUserDetails user) {
        long total = bookingRepository.countByCustomerId(user.getId());
        long completed = bookingRepository.countByCustomerIdAndStatus(user.getId(), BookingStatus.COMPLETED);
        long upcoming = bookingRepository.findByCustomerIdOrderByCreatedAtDesc(user.getId()).stream()
                .filter(b -> List.of(BookingStatus.CONFIRMED, BookingStatus.PROVIDER_ASSIGNED,
                        BookingStatus.ACCEPTED, BookingStatus.ON_THE_WAY, BookingStatus.IN_PROGRESS).contains(b.getStatus()))
                .count();
        List<Map<String, Object>> recent = bookingService.getCustomerBookings(user.getId()).stream().limit(5).toList();
        return ApiResponse.ok(Map.of(
                "totalBookings", total,
                "completedBookings", completed,
                "upcomingBookings", upcoming,
                "recentBookings", recent
        ));
    }

    @GetMapping("/bookings/{id}")
    public ApiResponse<Map<String, Object>> getBooking(@PathVariable Long id,
                                                       @AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok(bookingService.getBookingDetails(id, user));
    }

    @GetMapping("/bookings/track/{code}")
    public ApiResponse<Map<String, Object>> trackByCode(@PathVariable String code,
                                                        @AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok(bookingService.trackByCode(code, user));
    }

    @PatchMapping("/bookings/{id}/reschedule")
    public ApiResponse<Map<String, Object>> reschedule(@PathVariable Long id,
                                                       @RequestBody Map<String, String> body,
                                                       @AuthenticationPrincipal CustomUserDetails user) {
        LocalDate newDate = LocalDate.parse(body.get("appointmentDate"));
        String newSlot = body.get("timeSlot");
        return ApiResponse.ok("Booking rescheduled", bookingService.reschedule(id, newDate, newSlot, user));
    }

    @PostMapping("/bookings/{id}/cancel")
    public ApiResponse<Map<String, Object>> cancel(@PathVariable Long id,
                                                   @RequestBody(required = false) Map<String, String> body,
                                                   @AuthenticationPrincipal CustomUserDetails user) {
        String reason = body != null ? body.get("reason") : "Customer requested cancellation";
        return ApiResponse.ok("Booking cancelled", bookingService.cancelBooking(id, reason, user));
    }

    // ===================== REVIEWS =====================

    @GetMapping("/reviews/service/{serviceId}")
    public ApiResponse<List<Map<String, Object>>> serviceReviews(@PathVariable Long serviceId) {
        return ApiResponse.ok(reviewRepository.findByServiceIdAndVisibleTrueOrderByCreatedAtDesc(serviceId)
                .stream().map(bookingService::toReviewDto).toList());
    }

    @GetMapping("/reviews/mine")
    public ApiResponse<List<Map<String, Object>>> myReviews(@AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok(reviewRepository.findByCustomerIdOrderByCreatedAtDesc(user.getId())
                .stream().map(bookingService::toReviewDto).toList());
    }

    @PostMapping("/bookings/{id}/review")
    public ApiResponse<Map<String, Object>> submitReview(@PathVariable Long id,
                                                         @RequestBody Map<String, Object> body,
                                                         @AuthenticationPrincipal CustomUserDetails user) {
        int rating = Integer.parseInt(String.valueOf(body.get("rating")));
        String comment = body.get("comment") != null ? String.valueOf(body.get("comment")) : "";
        return ApiResponse.ok("Review submitted", bookingService.submitReview(id, rating, comment, user));
    }

    // ===================== ADMIN BOOKINGS & REVIEWS =====================

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/bookings")
    public ApiResponse<PageResponse<Map<String, Object>>> adminBookings(
            @RequestParam(required = false) BookingStatus status,
            @RequestParam(required = false) LocalDate fromDate,
            @RequestParam(required = false) LocalDate toDate,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {
        var res = bookingService.searchAdminBookings(status, fromDate, toDate, q,
                PageRequest.of(page, size, Sort.by("createdAt").descending()));
        return ApiResponse.ok(PageResponse.from(res));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/bookings/{id}")
    public ApiResponse<Map<String, Object>> adminBookingDetail(@PathVariable Long id,
                                                               @AuthenticationPrincipal CustomUserDetails admin) {
        return ApiResponse.ok(bookingService.getBookingDetails(id, admin));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/admin/bookings/{id}/assign-provider")
    public ApiResponse<Map<String, Object>> assignProvider(@PathVariable Long id,
                                                           @RequestBody Map<String, Long> body,
                                                           @AuthenticationPrincipal CustomUserDetails admin) {
        Long providerId = body.get("providerId");
        if (providerId == null) throw ApiException.badRequest("providerId is required");
        return ApiResponse.ok("Provider assigned", bookingService.assignProvider(id, providerId, admin.getEmail()));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'PROVIDER')")
    @PatchMapping("/admin/bookings/{id}/status")
    public ApiResponse<Map<String, Object>> updateStatus(@PathVariable Long id,
                                                         @RequestBody Map<String, String> body,
                                                         @AuthenticationPrincipal CustomUserDetails actor) {
        BookingStatus status = BookingStatus.valueOf(body.get("status"));
        String remarks = body.get("remarks");
        return ApiResponse.ok("Booking status updated", bookingService.updateStatus(id, status, remarks, actor.getEmail()));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/reviews")
    public ApiResponse<PageResponse<Map<String, Object>>> adminReviews(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        var res = reviewRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(page, size))
                .map(bookingService::toReviewDto);
        return ApiResponse.ok(PageResponse.from(res));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/admin/reviews/{id}/visibility")
    @Transactional
    public ApiResponse<Map<String, Object>> toggleReviewVisibility(@PathVariable Long id,
                                                                   @RequestBody Map<String, Boolean> body) {
        Review r = reviewRepository.findById(id).orElseThrow(() -> ApiException.notFound("Review not found"));
        r.setVisible(Boolean.TRUE.equals(body.get("visible")));
        return ApiResponse.ok("Review visibility updated", bookingService.toReviewDto(reviewRepository.save(r)));
    }
}
