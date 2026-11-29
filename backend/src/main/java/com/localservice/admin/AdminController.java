package com.localservice.admin;

import com.localservice.audit.AuditLog;
import com.localservice.audit.AuditService;
import com.localservice.booking.Booking;
import com.localservice.booking.BookingRepository;
import com.localservice.booking.BookingService;
import com.localservice.booking.BookingStatus;
import com.localservice.booking.CancellationRequestRepository;
import com.localservice.booking.ReviewRepository;
import com.localservice.common.ApiResponse;
import com.localservice.common.PageResponse;
import com.localservice.exception.ApiException;
import com.localservice.invoice.InvoiceRepository;
import com.localservice.notification.NotificationService;
import com.localservice.payment.RefundRepository;
import com.localservice.provider.ServiceProviderRepository;
import com.localservice.security.AuthService;
import com.localservice.security.CustomUserDetails;
import com.localservice.user.RoleName;
import com.localservice.user.User;
import com.localservice.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;

@RestController
@RequiredArgsConstructor
public class AdminController {

    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final ServiceProviderRepository providerRepository;
    private final RefundRepository refundRepository;
    private final ReviewRepository reviewRepository;
    private final InvoiceRepository invoiceRepository;
    private final CancellationRequestRepository cancellationRequestRepository;
    private final PlatformSettingRepository settingRepository;
    private final BookingService bookingService;
    private final AuditService auditService;
    private final NotificationService notificationService;

    private static final List<BookingStatus> REVENUE_STATUSES = List.of(
            BookingStatus.CONFIRMED, BookingStatus.PROVIDER_ASSIGNED,
            BookingStatus.ACCEPTED, BookingStatus.ON_THE_WAY,
            BookingStatus.IN_PROGRESS, BookingStatus.COMPLETED
    );

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/dashboard")
    public ApiResponse<Map<String, Object>> dashboard(
            @RequestParam(defaultValue = "6m") String range) {
        BigDecimal totalRevenue = bookingRepository.sumTotalAmountByStatusIn(REVENUE_STATUSES);
        long totalBookings = bookingRepository.count();
        long completedBookings = bookingRepository.countByStatus(BookingStatus.COMPLETED);
        long pendingBookings = bookingRepository.countByStatus(BookingStatus.PENDING_PAYMENT)
                + bookingRepository.countByStatus(BookingStatus.CONFIRMED)
                + bookingRepository.countByStatus(BookingStatus.PROVIDER_ASSIGNED);
        long cancelledBookings = bookingRepository.countByStatus(BookingStatus.CANCELLED)
                + bookingRepository.countByStatus(BookingStatus.REFUND_PENDING)
                + bookingRepository.countByStatus(BookingStatus.REFUNDED);
        long totalCustomers = userRepository.countByRole(RoleName.CUSTOMER);
        long totalProviders = providerRepository.count();
        long pendingRefunds = refundRepository.countByStatus("PENDING");

        List<Booking> allBookings = bookingRepository.findAll();
        Map<String, BigDecimal> trendMap = new LinkedHashMap<>();
        Map<String, Long> trendCount = new LinkedHashMap<>();
        String normalizedRange = range == null ? "6m" : range.trim().toLowerCase();

        if ("3d".equals(normalizedRange) || "7d".equals(normalizedRange) || "30d".equals(normalizedRange)) {
            int days = "3d".equals(normalizedRange) ? 3 : ("7d".equals(normalizedRange) ? 7 : 30);
            DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd MMM");
            LocalDate today = LocalDate.now();
            Map<LocalDate, String> dayKeys = new LinkedHashMap<>();
            for (int i = days - 1; i >= 0; i--) {
                LocalDate d = today.minusDays(i);
                String label = d.format(fmt);
                dayKeys.put(d, label);
                trendMap.put(label, BigDecimal.ZERO);
                trendCount.put(label, 0L);
            }
            for (Booking b : allBookings) {
                if (b.getCreatedAt() == null) continue;
                LocalDate d = b.getCreatedAt().atZone(ZoneId.systemDefault()).toLocalDate();
                String label = dayKeys.get(d);
                if (label != null) {
                    trendCount.put(label, trendCount.get(label) + 1);
                    if (REVENUE_STATUSES.contains(b.getStatus())) {
                        trendMap.put(label, trendMap.get(label).add(b.getTotalAmount()));
                    }
                }
            }
        } else {
            int months = "1y".equals(normalizedRange) ? 12 : 6;
            YearMonth current = YearMonth.now();
            for (int i = months - 1; i >= 0; i--) {
                String key = current.minusMonths(i).toString();
                trendMap.put(key, BigDecimal.ZERO);
                trendCount.put(key, 0L);
            }
            for (Booking b : allBookings) {
                if (b.getCreatedAt() == null) continue;
                String ym = YearMonth.from(b.getCreatedAt().atZone(ZoneId.systemDefault())).toString();
                if (trendMap.containsKey(ym)) {
                    trendCount.put(ym, trendCount.get(ym) + 1);
                    if (REVENUE_STATUSES.contains(b.getStatus())) {
                        trendMap.put(ym, trendMap.get(ym).add(b.getTotalAmount()));
                    }
                }
            }
        }

        List<Map<String, Object>> monthlyTrends = trendMap.entrySet().stream()
                .map(e -> Map.<String, Object>of(
                        "month", e.getKey(),
                        "revenue", e.getValue(),
                        "bookings", trendCount.get(e.getKey())
                )).toList();

        List<Map<String, Object>> bookingsByCategory = bookingRepository.countByCategory().stream()
                .map(row -> Map.<String, Object>of("name", row[0], "value", row[1]))
                .toList();

        List<Map<String, Object>> popularServices = bookingRepository.popularServices(PageRequest.of(0, 5)).stream()
                .map(row -> Map.<String, Object>of("name", row[0], "bookings", row[1], "revenue", row[2]))
                .toList();

        List<Map<String, Object>> recentBookings = bookingRepository
                .findAll(PageRequest.of(0, 6, Sort.by("createdAt").descending()))
                .stream().map(bookingService::toSummaryDto).toList();

        List<AuditLog> recentActivities = auditService
                .search(null, PageRequest.of(0, 8, Sort.by("createdAt").descending())).getContent();

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("totalRevenue", totalRevenue);
        data.put("totalBookings", totalBookings);
        data.put("completedBookings", completedBookings);
        data.put("pendingBookings", pendingBookings);
        data.put("cancelledBookings", cancelledBookings);
        data.put("totalCustomers", totalCustomers);
        data.put("totalProviders", totalProviders);
        data.put("pendingRefunds", pendingRefunds);
        data.put("monthlyTrends", monthlyTrends);
        data.put("bookingsByCategory", bookingsByCategory);
        data.put("popularServices", popularServices);
        data.put("recentBookings", recentBookings);
        data.put("recentActivities", recentActivities);
        return ApiResponse.ok(data);
    }

    // ===================== USER MANAGEMENT =====================

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/users")
    public ApiResponse<PageResponse<Map<String, Object>>> listUsers(
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        String query = (q == null || q.isBlank()) ? null : q.trim();
        var res = userRepository.searchByRole(RoleName.CUSTOMER, query,
                PageRequest.of(page, size, Sort.by("createdAt").descending()))
                .map(u -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", u.getId());
                    m.put("fullName", u.getFullName());
                    m.put("email", u.getEmail());
                    m.put("phone", u.getPhone());
                    m.put("active", u.isActive());
                    m.put("bookingCount", bookingRepository.countByCustomerId(u.getId()));
                    m.put("createdAt", u.getCreatedAt() != null ? u.getCreatedAt().toString() : "");
                    return m;
                });
        return ApiResponse.ok(PageResponse.from(res));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/users/{id}")
    public ApiResponse<Map<String, Object>> customerDetails(@PathVariable Long id) {
        User u = userRepository.findById(id).orElseThrow(() -> ApiException.notFound("Customer not found"));
        return ApiResponse.ok(Map.of(
                "user", AuthService.toSummary(u),
                "bookings", bookingService.getCustomerBookings(id)
        ));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/admin/users/{id}/status")
    @Transactional
    public ApiResponse<Void> toggleUserStatus(@PathVariable Long id,
                                              @RequestBody Map<String, Boolean> body,
                                              @AuthenticationPrincipal CustomUserDetails admin) {
        User u = userRepository.findById(id).orElseThrow(() -> ApiException.notFound("User not found"));
        u.setActive(Boolean.TRUE.equals(body.get("active")));
        userRepository.save(u);
        auditService.log(admin.getEmail(), "USER_STATUS_CHANGED", "User", String.valueOf(id), "active=" + u.isActive());
        return ApiResponse.ok("User status updated", null);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/admin/users/{id}")
    @Transactional
    public ApiResponse<Void> deleteUser(@PathVariable Long id,
                                        @AuthenticationPrincipal CustomUserDetails admin) {
        User u = userRepository.findById(id).orElseThrow(() -> ApiException.notFound("Customer not found"));
        if (u.hasRole(RoleName.ADMIN)) {
            throw ApiException.forbidden("Administrator accounts cannot be deleted");
        }
        if (u.getId().equals(admin.getId())) {
            throw ApiException.badRequest("You cannot delete your own account");
        }

        String deletedEmail = u.getEmail();
        List<Booking> userBookings = bookingRepository.findByCustomerIdOrderByCreatedAtDesc(id);
        for (Booking b : userBookings) {
            refundRepository.deleteAll(refundRepository.findByBookingIdOrderByCreatedAtDesc(b.getId()));
            cancellationRequestRepository.findByBookingId(b.getId()).ifPresent(cancellationRequestRepository::delete);
        }
        reviewRepository.deleteAll(reviewRepository.findByCustomerIdOrderByCreatedAtDesc(id));
        invoiceRepository.deleteAll(invoiceRepository.findByCustomerIdOrderByIssuedAtDesc(id));
        bookingRepository.deleteAll(userBookings);
        bookingRepository.flush();

        userRepository.delete(u);
        auditService.log(admin.getEmail(), "USER_DELETED", "User", String.valueOf(id), "Deleted customer " + deletedEmail);
        return ApiResponse.ok("Customer account deleted", null);
    }

    // ===================== AUDIT LOGS & SETTINGS =====================

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/audit-logs")
    public ApiResponse<PageResponse<AuditLog>> auditLogs(
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size) {
        return ApiResponse.ok(PageResponse.from(
                auditService.search(q, PageRequest.of(page, size, Sort.by("createdAt").descending()))));
    }

    @GetMapping("/settings/public")
    public ApiResponse<Map<String, String>> publicSettings() {
        Map<String, String> map = new LinkedHashMap<>();
        settingRepository.findAll().forEach(s -> map.put(s.getSettingKey(), s.getSettingValue()));
        return ApiResponse.ok(map);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/settings")
    public ApiResponse<List<PlatformSetting>> adminSettings() {
        return ApiResponse.ok(settingRepository.findAll(Sort.by("settingKey").ascending()));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/admin/settings")
    @Transactional
    public ApiResponse<List<PlatformSetting>> updateSettings(@RequestBody Map<String, String> updates,
                                                             @AuthenticationPrincipal CustomUserDetails admin) {
        updates.forEach((key, value) -> {
            PlatformSetting ps = settingRepository.findById(key)
                    .orElse(PlatformSetting.builder().settingKey(key).build());
            ps.setSettingValue(value);
            settingRepository.save(ps);
        });
        auditService.log(admin.getEmail(), "SETTINGS_UPDATED", "PlatformSetting", "BULK", updates.keySet().toString());
        return ApiResponse.ok("Settings saved", settingRepository.findAll(Sort.by("settingKey").ascending()));
    }

    @PostMapping("/support/contact")
    public ApiResponse<Void> contactSupport(@RequestBody Map<String, String> body) {
        String name = body.getOrDefault("name", "Visitor");
        String email = body.getOrDefault("email", "");
        String subject = body.getOrDefault("subject", "Support Inquiry");
        String message = body.getOrDefault("message", "");
        auditService.log(email, "SUPPORT_INQUIRY", "Support", "CONTACT", subject + ": " + message);
        notificationService.sendEmailSafe(
                "support@localservice.com",
                "[Support] " + subject,
                "New Support Inquiry from " + name,
                message,
                Map.of("From", name, "Email", email, "Subject", subject),
                null, null
        );
        return ApiResponse.ok("Thank you! Our support team will get back to you within 24 hours.", null);
    }
}
