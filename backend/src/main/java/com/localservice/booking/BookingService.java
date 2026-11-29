package com.localservice.booking;

import com.localservice.admin.PlatformSetting;
import com.localservice.admin.PlatformSettingRepository;
import com.localservice.audit.AuditService;
import com.localservice.catalog.*;
import com.localservice.config.AppProperties;
import com.localservice.exception.ApiException;
import com.localservice.invoice.InvoiceService;
import com.localservice.notification.NotificationService;
import com.localservice.payment.Payment;
import com.localservice.payment.PaymentRepository;
import com.localservice.payment.Refund;
import com.localservice.payment.RefundRepository;
import com.localservice.provider.ServiceProvider;
import com.localservice.provider.ServiceProviderRepository;
import com.localservice.security.CustomUserDetails;
import com.localservice.user.Address;
import com.localservice.user.AddressRepository;
import com.localservice.user.User;
import com.localservice.user.UserRepository;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
public class BookingService {

    private final BookingRepository bookingRepository;
    private final BookingStatusHistoryRepository historyRepository;
    private final CancellationRequestRepository cancellationRepository;
    private final ReviewRepository reviewRepository;
    private final ServiceItemRepository serviceRepository;
    private final CouponRepository couponRepository;
    private final AddressRepository addressRepository;
    private final UserRepository userRepository;
    private final ServiceProviderRepository providerRepository;
    private final PaymentRepository paymentRepository;
    private final RefundRepository refundRepository;
    private final PlatformSettingRepository settingRepository;
    private final InvoiceService invoiceService;
    private final NotificationService notificationService;
    private final AuditService auditService;
    private final AppProperties appProperties;

    private static final List<BookingStatus> ACTIVE_SLOT_STATUSES = List.of(
            BookingStatus.PENDING_PAYMENT, BookingStatus.CONFIRMED,
            BookingStatus.PROVIDER_ASSIGNED, BookingStatus.ACCEPTED,
            BookingStatus.ON_THE_WAY, BookingStatus.IN_PROGRESS
    );

    private static final List<BookingStatus> PROVIDER_BUSY_STATUSES = List.of(
            BookingStatus.PROVIDER_ASSIGNED, BookingStatus.ACCEPTED,
            BookingStatus.ON_THE_WAY, BookingStatus.IN_PROGRESS
    );

    @Transactional
    public Map<String, Object> createBooking(Long customerId, CreateBookingRequest req) {
        if (!req.isTermsAccepted()) {
            throw ApiException.badRequest("You must accept the Terms & Conditions and Cancellation Policy");
        }
        if (req.getAppointmentDate().isBefore(LocalDate.now())) {
            throw ApiException.badRequest("Appointment date cannot be in the past");
        }

        User customer = userRepository.findById(customerId)
                .orElseThrow(() -> ApiException.notFound("Customer not found"));
        ServiceItem service = serviceRepository.findById(req.getServiceId())
                .orElseThrow(() -> ApiException.notFound("Service not found"));
        if (!service.isActive()) {
            throw ApiException.badRequest("This service is currently unavailable");
        }

        // Prevent duplicate active booking for same customer, service, date and slot
        if (bookingRepository.existsByCustomerIdAndServiceIdAndAppointmentDateAndTimeSlotAndStatusIn(
                customerId, service.getId(), req.getAppointmentDate(), req.getTimeSlot(), ACTIVE_SLOT_STATUSES)) {
            throw ApiException.conflict("You already have an active booking for this service at the selected date and time slot");
        }

        Address address = null;
        String addressSnapshot;
        if (req.getAddressId() != null) {
            address = addressRepository.findByIdAndUserId(req.getAddressId(), customerId)
                    .orElseThrow(() -> ApiException.notFound("Selected address not found"));
            addressSnapshot = address.formatFull();
        } else if (req.getCustomAddress() != null && !req.getCustomAddress().isBlank()) {
            addressSnapshot = req.getCustomAddress().trim();
        } else {
            throw ApiException.badRequest("Service address is required");
        }

        BigDecimal base = service.getBasePrice();
        BigDecimal discount = BigDecimal.ZERO;
        String appliedCoupon = null;

        if (req.getCouponCode() != null && !req.getCouponCode().isBlank()) {
            Coupon coupon = couponRepository.findByCodeIgnoreCase(req.getCouponCode().trim())
                    .orElseThrow(() -> ApiException.badRequest("Invalid coupon code"));
            if (!coupon.isActive() || base.compareTo(coupon.getMinOrderAmount()) < 0) {
                throw ApiException.badRequest("Coupon is not applicable for this booking");
            }
            discount = CatalogController.computeDiscount(coupon, base);
            appliedCoupon = coupon.getCode();
            coupon.setUsedCount(coupon.getUsedCount() + 1);
            couponRepository.save(coupon);
        }

        BigDecimal taxable = base.subtract(discount).max(BigDecimal.ZERO);
        BigDecimal tax = taxable.multiply(service.getTaxRate())
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        BigDecimal total = taxable.add(tax);

        String code = "BK" + LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE)
                + String.format("%04d", new Random().nextInt(10000));

        Booking booking = bookingRepository.save(Booking.builder()
                .bookingCode(code)
                .customer(customer)
                .service(service)
                .address(address)
                .serviceAddressSnapshot(addressSnapshot)
                .contactName(req.getContactName() != null && !req.getContactName().isBlank() ? req.getContactName().trim() : customer.getFullName())
                .contactPhone(req.getContactPhone() != null && !req.getContactPhone().isBlank() ? req.getContactPhone().trim() : customer.getPhone())
                .problemDescription(req.getProblemDescription())
                .appointmentDate(req.getAppointmentDate())
                .timeSlot(req.getTimeSlot())
                .status(BookingStatus.PENDING_PAYMENT)
                .baseAmount(base)
                .taxAmount(tax)
                .discountAmount(discount)
                .totalAmount(total)
                .couponCode(appliedCoupon)
                .termsAccepted(true)
                .build());

        recordHistory(booking, BookingStatus.PENDING_PAYMENT, "Booking created, awaiting payment", customer.getEmail());
        auditService.log(customer.getEmail(), "BOOKING_CREATED", "Booking", booking.getBookingCode(),
                service.getName() + " for " + booking.getAppointmentDate());
        return toDetailDto(booking);
    }

    @Transactional
    public Booking confirmBookingAfterVerifiedPayment(Booking booking, String paymentRef) {
        if (booking.getStatus() == BookingStatus.CONFIRMED || booking.getStatus() == BookingStatus.PROVIDER_ASSIGNED
                || booking.getStatus() == BookingStatus.COMPLETED) {
            return booking; // Idempotent
        }
        booking.setStatus(BookingStatus.CONFIRMED);
        booking = bookingRepository.save(booking);
        recordHistory(booking, BookingStatus.CONFIRMED, "Payment verified (" + paymentRef + "). Booking confirmed.", "SYSTEM");

        invoiceService.ensureInvoiceForBooking(booking, paymentRef, "PAID");

        notificationService.create(booking.getCustomer(),
                "Booking Confirmed — " + booking.getBookingCode(),
                "Your booking for " + booking.getService().getName() + " on " + booking.getAppointmentDate() + " (" + booking.getTimeSlot() + ") is confirmed.",
                "BOOKING", booking.getBookingCode());

        Map<String, String> details = new LinkedHashMap<>();
        details.put("Customer Name", booking.getCustomer().getFullName());
        details.put("Booking ID", booking.getBookingCode());
        details.put("Service", booking.getService().getName());
        details.put("Service Address", booking.getServiceAddressSnapshot());
        details.put("Appointment Date", booking.getAppointmentDate().toString());
        details.put("Time Slot", booking.getTimeSlot());
        details.put("Total Paid", "Rs. " + booking.getTotalAmount());
        details.put("Payment Status", "PAID (" + paymentRef + ")");

        notificationService.sendEmailSafe(
                booking.getCustomer().getEmail(),
                "Booking Confirmed — " + booking.getBookingCode(),
                "Booking Confirmed!",
                "Hi " + booking.getCustomer().getFullName() + ", your service booking has been confirmed.",
                details,
                "Track Your Booking",
                appProperties.getCustomerAppUrl() + "/bookings/" + booking.getId() + "/track"
        );
        return booking;
    }

    @Transactional
    public void markPaymentFailed(Booking booking, String reason) {
        if (booking.getStatus() == BookingStatus.PENDING_PAYMENT) {
            booking.setStatus(BookingStatus.PAYMENT_FAILED);
            bookingRepository.save(booking);
            recordHistory(booking, BookingStatus.PAYMENT_FAILED, "Payment failed: " + reason, "SYSTEM");
        }
    }

    @Transactional
    public Map<String, Object> assignProvider(Long bookingId, Long providerId, String adminEmail) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> ApiException.notFound("Booking not found"));
        if (booking.getStatus() != BookingStatus.CONFIRMED && booking.getStatus() != BookingStatus.REJECTED) {
            throw ApiException.badRequest("Provider can only be assigned to a CONFIRMED or REJECTED booking");
        }
        ServiceProvider provider = providerRepository.findById(providerId)
                .orElseThrow(() -> ApiException.notFound("Provider not found"));
        if (!provider.isAvailable() || !provider.isVerified()) {
            throw ApiException.conflict("Selected provider is not currently available or verified");
        }
        if (bookingRepository.existsByProviderIdAndAppointmentDateAndTimeSlotAndStatusIn(
                providerId, booking.getAppointmentDate(), booking.getTimeSlot(), PROVIDER_BUSY_STATUSES)) {
            throw ApiException.conflict("Provider is already booked for " + booking.getAppointmentDate() + " (" + booking.getTimeSlot() + ")");
        }

        booking.setProvider(provider);
        booking.setStatus(BookingStatus.PROVIDER_ASSIGNED);
        bookingRepository.save(booking);
        recordHistory(booking, BookingStatus.PROVIDER_ASSIGNED,
                "Assigned to provider " + provider.getFullName(), adminEmail);

        notificationService.create(booking.getCustomer(),
                "Technician Assigned — " + booking.getBookingCode(),
                provider.getFullName() + " has been assigned to your " + booking.getService().getName() + " booking.",
                "BOOKING", booking.getBookingCode());

        notificationService.sendEmailSafe(
                booking.getCustomer().getEmail(),
                "Provider Assigned — " + booking.getBookingCode(),
                "Service Provider Assigned",
                provider.getFullName() + " has been assigned to your booking.",
                Map.of("Booking ID", booking.getBookingCode(), "Provider", provider.getFullName(), "Phone", provider.getPhone()),
                "Track Booking",
                appProperties.getCustomerAppUrl() + "/bookings/" + booking.getId() + "/track"
        );

        auditService.log(adminEmail, "PROVIDER_ASSIGNED", "Booking", booking.getBookingCode(),
                "Provider " + provider.getFullName() + " (#" + provider.getId() + ")");
        return toDetailDto(booking);
    }

    @Transactional
    public Map<String, Object> updateStatus(Long bookingId, BookingStatus newStatus, String remarks, String actorEmail) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> ApiException.notFound("Booking not found"));

        booking.setStatus(newStatus);
        if (newStatus == BookingStatus.COMPLETED && booking.getProvider() != null) {
            ServiceProvider p = booking.getProvider();
            p.setCompletedJobs(p.getCompletedJobs() + 1);
            providerRepository.save(p);
        }
        bookingRepository.save(booking);
        recordHistory(booking, newStatus, remarks != null ? remarks : "Status updated to " + newStatus.name(), actorEmail);

        notificationService.create(booking.getCustomer(),
                "Booking Update: " + newStatus.name().replace("_", " "),
                "Booking " + booking.getBookingCode() + " is now " + newStatus.name().replace("_", " ") + ".",
                "BOOKING", booking.getBookingCode());

        if (newStatus == BookingStatus.COMPLETED) {
            notificationService.sendEmailSafe(
                    booking.getCustomer().getEmail(),
                    "Service Completed — " + booking.getBookingCode(),
                    "Service Completed!",
                    "Your " + booking.getService().getName() + " service has been completed. You can now download your tax invoice and leave a review.",
                    Map.of("Booking ID", booking.getBookingCode(), "Service", booking.getService().getName()),
                    "Download Invoice & Review",
                    appProperties.getCustomerAppUrl() + "/bookings/" + booking.getId()
            );
        }

        auditService.log(actorEmail, "BOOKING_STATUS_UPDATED", "Booking", booking.getBookingCode(), newStatus.name());
        return toDetailDto(booking);
    }

    @Transactional
    public Map<String, Object> reschedule(Long bookingId, LocalDate newDate, String newSlot, CustomUserDetails user) {
        Booking booking = getAuthorizedBooking(bookingId, user);
        if (List.of(BookingStatus.IN_PROGRESS, BookingStatus.COMPLETED, BookingStatus.CANCELLED, BookingStatus.REFUNDED)
                .contains(booking.getStatus())) {
            throw ApiException.badRequest("This booking cannot be rescheduled in its current status");
        }
        if (newDate.isBefore(LocalDate.now())) {
            throw ApiException.badRequest("New appointment date cannot be in the past");
        }

        booking.setAppointmentDate(newDate);
        booking.setTimeSlot(newSlot);
        bookingRepository.save(booking);
        recordHistory(booking, booking.getStatus(),
                "Rescheduled to " + newDate + " (" + newSlot + ")", user.getEmail());

        notificationService.create(booking.getCustomer(),
                "Booking Rescheduled — " + booking.getBookingCode(),
                "Your appointment has been moved to " + newDate + " (" + newSlot + ").",
                "BOOKING", booking.getBookingCode());

        auditService.log(user.getEmail(), "BOOKING_RESCHEDULED", "Booking", booking.getBookingCode(),
                newDate + " " + newSlot);
        return toDetailDto(booking);
    }

    @Transactional
    public Map<String, Object> cancelBooking(Long bookingId, String reason, CustomUserDetails user) {
        Booking booking = getAuthorizedBooking(bookingId, user);
        if (List.of(BookingStatus.IN_PROGRESS, BookingStatus.COMPLETED, BookingStatus.CANCELLED,
                BookingStatus.REFUND_PENDING, BookingStatus.REFUNDED).contains(booking.getStatus())) {
            throw ApiException.badRequest("Booking cannot be cancelled once service has started or already cancelled");
        }

        // Evaluate configurable cancellation policy
        int freeHours = getIntSetting("cancellation.free_window_hours", 24);
        int partialHours = getIntSetting("cancellation.partial_window_hours", 12);
        int partialFeePct = getIntSetting("cancellation.partial_fee_percent", 25);
        int lateFeePct = getIntSetting("cancellation.late_fee_percent", 50);
        BigDecimal assignedFee = new BigDecimal(getIntSetting("cancellation.after_provider_assigned_fee", 100));

        LocalDateTime apptDateTime = LocalDateTime.of(booking.getAppointmentDate(), LocalTime.of(9, 0));
        long hoursUntil = Duration.between(LocalDateTime.now(), apptDateTime).toHours();

        BigDecimal fee = BigDecimal.ZERO;
        String policyApplied;

        if (booking.getStatus() == BookingStatus.PENDING_PAYMENT || booking.getStatus() == BookingStatus.PAYMENT_FAILED) {
            policyApplied = "Unpaid booking cancelled with no fee";
        } else if (hoursUntil >= freeHours) {
            policyApplied = "Full refund eligible (cancelled >" + freeHours + "h before appointment)";
        } else if (hoursUntil >= partialHours) {
            fee = booking.getTotalAmount().multiply(BigDecimal.valueOf(partialFeePct))
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            policyApplied = partialFeePct + "% cancellation fee (cancelled between " + partialHours + "-" + freeHours + "h)";
        } else {
            fee = booking.getTotalAmount().multiply(BigDecimal.valueOf(lateFeePct))
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            policyApplied = lateFeePct + "% late cancellation fee (cancelled <" + partialHours + "h)";
        }

        if (booking.getProvider() != null && fee.compareTo(assignedFee) < 0
                && booking.getStatus() != BookingStatus.PENDING_PAYMENT) {
            fee = assignedFee.min(booking.getTotalAmount());
            policyApplied += " + provider assignment rule applied";
        }

        Payment capturedPayment = paymentRepository
                .findFirstByBookingIdAndStatusOrderByCreatedAtDesc(booking.getId(), "CAPTURED")
                .orElse(null);

        BigDecimal refundable = capturedPayment != null
                ? booking.getTotalAmount().subtract(fee).max(BigDecimal.ZERO)
                : BigDecimal.ZERO;

        BookingStatus finalStatus = refundable.signum() > 0 ? BookingStatus.REFUND_PENDING : BookingStatus.CANCELLED;
        booking.setStatus(finalStatus);
        bookingRepository.save(booking);

        User requester = userRepository.findById(user.getId()).orElseThrow();
        CancellationRequest cr = cancellationRepository.save(CancellationRequest.builder()
                .booking(booking)
                .requestedBy(requester)
                .reason(reason != null && !reason.isBlank() ? reason.trim() : "Customer requested cancellation")
                .cancellationFee(fee)
                .refundableAmount(refundable)
                .policyApplied(policyApplied)
                .status(refundable.signum() > 0 ? "REFUND_PENDING" : "NO_REFUND")
                .build());

        if (capturedPayment != null && refundable.signum() > 0) {
            refundRepository.save(Refund.builder()
                    .booking(booking)
                    .payment(capturedPayment)
                    .cancellationRequest(cr)
                    .amount(refundable)
                    .status("PENDING")
                    .adminRemarks("Auto-queued upon cancellation: " + policyApplied)
                    .build());
        }

        recordHistory(booking, finalStatus, "Cancelled: " + cr.getReason() + " (" + policyApplied + ")", user.getEmail());

        notificationService.create(booking.getCustomer(),
                "Booking Cancelled — " + booking.getBookingCode(),
                refundable.signum() > 0
                        ? "Booking cancelled. Refund of Rs. " + refundable + " is pending admin approval."
                        : "Booking cancelled successfully.",
                "CANCELLATION", booking.getBookingCode());

        auditService.log(user.getEmail(), "BOOKING_CANCELLED", "Booking", booking.getBookingCode(), policyApplied);
        return toDetailDto(booking);
    }

    @Transactional
    public Map<String, Object> submitReview(Long bookingId, int rating, String comment, CustomUserDetails user) {
        if (rating < 1 || rating > 5) {
            throw ApiException.badRequest("Rating must be between 1 and 5");
        }
        Booking booking = getAuthorizedBooking(bookingId, user);
        if (booking.getStatus() != BookingStatus.COMPLETED) {
            throw ApiException.badRequest("You can only review a completed booking");
        }
        if (reviewRepository.findByBookingId(bookingId).isPresent()) {
            throw ApiException.conflict("You have already reviewed this booking");
        }

        Review review = reviewRepository.save(Review.builder()
                .booking(booking)
                .customer(booking.getCustomer())
                .service(booking.getService())
                .provider(booking.getProvider())
                .rating(rating)
                .comment(comment)
                .visible(true)
                .build());

        // Recalculate service rating
        List<Review> serviceReviews = reviewRepository.findByServiceIdAndVisibleTrueOrderByCreatedAtDesc(booking.getService().getId());
        double avg = serviceReviews.stream().mapToInt(Review::getRating).average().orElse(rating);
        ServiceItem s = booking.getService();
        s.setAverageRating(BigDecimal.valueOf(avg).setScale(2, RoundingMode.HALF_UP));
        s.setReviewCount(serviceReviews.size());
        serviceRepository.save(s);

        return toReviewDto(review);
    }

    public Booking getAuthorizedBooking(Long bookingId, CustomUserDetails user) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> ApiException.notFound("Booking not found"));
        if (!user.isAdmin() && !booking.getCustomer().getId().equals(user.getId())) {
            throw ApiException.forbidden("You do not have permission to access this booking");
        }
        return booking;
    }

    public Map<String, Object> getBookingDetails(Long bookingId, CustomUserDetails user) {
        return toDetailDto(getAuthorizedBooking(bookingId, user));
    }

    public Map<String, Object> trackByCode(String code, CustomUserDetails user) {
        Booking booking = bookingRepository.findByBookingCode(code.trim().toUpperCase())
                .orElseThrow(() -> ApiException.notFound("No booking found with code: " + code));
        if (!user.isAdmin() && !booking.getCustomer().getId().equals(user.getId())) {
            throw ApiException.forbidden("You do not have permission to view this booking");
        }
        return toDetailDto(booking);
    }

    public List<Map<String, Object>> getCustomerBookings(Long customerId) {
        return bookingRepository.findByCustomerIdOrderByCreatedAtDesc(customerId)
                .stream().map(this::toSummaryDto).toList();
    }

    public Page<Map<String, Object>> searchAdminBookings(BookingStatus status, LocalDate fromDate, LocalDate toDate,
                                                         String q, Pageable pageable) {
        String query = (q == null || q.isBlank()) ? null : q.trim();
        return bookingRepository.searchAdmin(status, fromDate, toDate, query, pageable).map(this::toSummaryDto);
    }

    public void recordHistory(Booking booking, BookingStatus status, String remarks, String actor) {
        historyRepository.save(BookingStatusHistory.builder()
                .booking(booking)
                .status(status)
                .remarks(remarks)
                .changedBy(actor)
                .build());
    }

    public Map<String, Object> toSummaryDto(Booking b) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", b.getId());
        m.put("bookingCode", b.getBookingCode());
        m.put("status", b.getStatus().name());
        m.put("appointmentDate", b.getAppointmentDate().toString());
        m.put("timeSlot", b.getTimeSlot());
        m.put("baseAmount", b.getBaseAmount());
        m.put("taxAmount", b.getTaxAmount());
        m.put("discountAmount", b.getDiscountAmount());
        m.put("totalAmount", b.getTotalAmount());
        m.put("serviceId", b.getService().getId());
        m.put("serviceName", b.getService().getName());
        m.put("serviceImage", b.getService().getImageUrl());
        m.put("categoryName", b.getService().getCategory().getName());
        m.put("customerId", b.getCustomer().getId());
        m.put("customerName", b.getCustomer().getFullName());
        m.put("customerEmail", b.getCustomer().getEmail());
        m.put("contactPhone", b.getContactPhone());
        m.put("serviceAddress", b.getServiceAddressSnapshot());
        if (b.getProvider() != null) {
            m.put("provider", Map.of(
                    "id", b.getProvider().getId(),
                    "fullName", b.getProvider().getFullName(),
                    "phone", b.getProvider().getPhone(),
                    "averageRating", b.getProvider().getAverageRating(),
                    "completedJobs", b.getProvider().getCompletedJobs(),
                    "avatarUrl", b.getProvider().getAvatarUrl() != null ? b.getProvider().getAvatarUrl() : ""
            ));
        }
        m.put("createdAt", b.getCreatedAt() != null ? b.getCreatedAt().toString() : "");
        return m;
    }

    public Map<String, Object> toDetailDto(Booking b) {
        Map<String, Object> m = new LinkedHashMap<>(toSummaryDto(b));
        m.put("contactName", b.getContactName());
        m.put("problemDescription", b.getProblemDescription());
        m.put("couponCode", b.getCouponCode());
        m.put("history", historyRepository.findByBookingIdOrderByCreatedAtAsc(b.getId()).stream().map(h -> Map.of(
                "status", h.getStatus().name(),
                "remarks", h.getRemarks() != null ? h.getRemarks() : "",
                "changedBy", h.getChangedBy() != null ? h.getChangedBy() : "",
                "timestamp", h.getCreatedAt() != null ? h.getCreatedAt().toString() : ""
        )).toList());
        cancellationRepository.findByBookingId(b.getId()).ifPresent(cr -> m.put("cancellation", Map.of(
                "reason", cr.getReason(),
                "cancellationFee", cr.getCancellationFee(),
                "refundableAmount", cr.getRefundableAmount(),
                "policyApplied", cr.getPolicyApplied() != null ? cr.getPolicyApplied() : "",
                "status", cr.getStatus(),
                "createdAt", cr.getCreatedAt() != null ? cr.getCreatedAt().toString() : ""
        )));
        reviewRepository.findByBookingId(b.getId()).ifPresent(r -> m.put("review", toReviewDto(r)));
        List<Payment> pays = paymentRepository.findByBookingIdOrderByCreatedAtDesc(b.getId());
        if (!pays.isEmpty()) {
            Payment p = pays.get(0);
            m.put("payment", Map.of(
                    "id", p.getId(),
                    "razorpayOrderId", p.getRazorpayOrderId(),
                    "razorpayPaymentId", p.getRazorpayPaymentId() != null ? p.getRazorpayPaymentId() : "",
                    "status", p.getStatus(),
                    "amount", p.getAmount(),
                    "method", p.getPaymentMethod() != null ? p.getPaymentMethod() : "Online"
            ));
        }
        return m;
    }

    public Map<String, Object> toReviewDto(Review r) {
        return Map.of(
                "id", r.getId(),
                "bookingId", r.getBooking().getId(),
                "serviceId", r.getService().getId(),
                "serviceName", r.getService().getName(),
                "customerName", r.getCustomer().getFullName(),
                "rating", r.getRating(),
                "comment", r.getComment() != null ? r.getComment() : "",
                "visible", r.isVisible(),
                "createdAt", r.getCreatedAt() != null ? r.getCreatedAt().toString() : ""
        );
    }

    private int getIntSetting(String key, int fallback) {
        return settingRepository.findById(key)
                .map(PlatformSetting::getSettingValue)
                .map(v -> {
                    try { return Integer.parseInt(v.trim()); } catch (Exception e) { return fallback; }
                })
                .orElse(fallback);
    }

    @Data
    public static class CreateBookingRequest {
        private Long serviceId;
        private Long addressId;
        private String customAddress;
        private String contactName;
        private String contactPhone;
        private String problemDescription;
        private LocalDate appointmentDate;
        private String timeSlot;
        private String couponCode;
        private boolean termsAccepted;
    }
}
