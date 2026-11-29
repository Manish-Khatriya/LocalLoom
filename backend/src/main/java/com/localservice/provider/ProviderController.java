package com.localservice.provider;

import com.localservice.audit.AuditService;
import com.localservice.booking.Booking;
import com.localservice.booking.BookingRepository;
import com.localservice.booking.BookingStatus;
import com.localservice.catalog.ServiceCategory;
import com.localservice.catalog.ServiceCategoryRepository;
import com.localservice.common.ApiResponse;
import com.localservice.common.PageResponse;
import com.localservice.exception.ApiException;
import com.localservice.security.CustomUserDetails;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.*;

@RestController
@RequiredArgsConstructor
public class ProviderController {

    private final ServiceProviderRepository providerRepository;
    private final ProviderAvailabilityRepository availabilityRepository;
    private final ServiceCategoryRepository categoryRepository;
    private final BookingRepository bookingRepository;
    private final AuditService auditService;

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/providers")
    public ApiResponse<PageResponse<Map<String, Object>>> listProviders(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        String query = (q == null || q.isBlank()) ? null : q.trim();
        Page<Map<String, Object>> res = providerRepository
                .search(categoryId, query, PageRequest.of(page, size, Sort.by("createdAt").descending()))
                .map(this::toProviderDto);
        return ApiResponse.ok(PageResponse.from(res));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/providers/available")
    public ApiResponse<List<Map<String, Object>>> availableProviders(
            @RequestParam(required = false) LocalDate date,
            @RequestParam(required = false) String timeSlot,
            @RequestParam(required = false) Long categoryId) {
        List<BookingStatus> busyStatuses = List.of(
                BookingStatus.PROVIDER_ASSIGNED, BookingStatus.ACCEPTED,
                BookingStatus.ON_THE_WAY, BookingStatus.IN_PROGRESS);

        List<Map<String, Object>> result = providerRepository.findByAvailableTrueAndVerifiedTrue().stream()
                .filter(p -> categoryId == null || p.getCategories().stream().anyMatch(c -> c.getId().equals(categoryId)))
                .filter(p -> {
                    if (date == null || timeSlot == null || timeSlot.isBlank()) return true;
                    return !bookingRepository.existsByProviderIdAndAppointmentDateAndTimeSlotAndStatusIn(
                            p.getId(), date, timeSlot, busyStatuses);
                })
                .map(this::toProviderDto)
                .toList();
        return ApiResponse.ok(result);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/providers/{id}")
    public ApiResponse<Map<String, Object>> getProviderDetails(@PathVariable Long id) {
        ServiceProvider p = providerRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Provider not found"));
        Map<String, Object> dto = new LinkedHashMap<>(toProviderDto(p));
        List<Booking> jobs = bookingRepository.findByProviderIdOrderByAppointmentDateDesc(id);
        dto.put("assignedBookings", jobs.stream().map(b -> Map.of(
                "id", b.getId(),
                "bookingCode", b.getBookingCode(),
                "serviceName", b.getService().getName(),
                "customerName", b.getCustomer().getFullName(),
                "appointmentDate", b.getAppointmentDate().toString(),
                "timeSlot", b.getTimeSlot(),
                "status", b.getStatus().name(),
                "totalAmount", b.getTotalAmount()
        )).toList());
        dto.put("availability", availabilityRepository
                .findByProviderIdAndAvailableDateGreaterThanEqualOrderByAvailableDateAsc(id, LocalDate.now())
                .stream().map(a -> Map.of(
                        "id", a.getId(),
                        "date", a.getAvailableDate().toString(),
                        "timeSlot", a.getTimeSlot(),
                        "booked", a.isBooked()
                )).toList());
        return ApiResponse.ok(dto);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/admin/providers")
    @Transactional
    public ApiResponse<Map<String, Object>> createProvider(@Valid @RequestBody ProviderRequest req,
                                                           @AuthenticationPrincipal CustomUserDetails admin) {
        if (providerRepository.findByEmailIgnoreCase(req.getEmail()).isPresent()) {
            throw ApiException.conflict("Provider with this email already exists");
        }
        Set<ServiceCategory> cats = req.getCategoryIds() != null
                ? new HashSet<>(categoryRepository.findAllById(req.getCategoryIds()))
                : new HashSet<>();
        ServiceProvider p = providerRepository.save(ServiceProvider.builder()
                .fullName(req.getFullName().trim())
                .email(req.getEmail().trim().toLowerCase())
                .phone(req.getPhone().trim())
                .bio(req.getBio())
                .experienceYears(req.getExperienceYears())
                .city(req.getCity().trim())
                .avatarUrl(req.getAvatarUrl())
                .available(req.isAvailable())
                .verified(req.isVerified())
                .categories(cats)
                .build());
        auditService.log(admin.getEmail(), "PROVIDER_CREATED", "ServiceProvider", String.valueOf(p.getId()), p.getFullName());
        return ApiResponse.ok("Provider created", toProviderDto(p));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/admin/providers/{id}")
    @Transactional
    public ApiResponse<Map<String, Object>> updateProvider(@PathVariable Long id,
                                                           @Valid @RequestBody ProviderRequest req,
                                                           @AuthenticationPrincipal CustomUserDetails admin) {
        ServiceProvider p = providerRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Provider not found"));
        p.setFullName(req.getFullName().trim());
        p.setPhone(req.getPhone().trim());
        p.setBio(req.getBio());
        p.setExperienceYears(req.getExperienceYears());
        p.setCity(req.getCity().trim());
        p.setAvatarUrl(req.getAvatarUrl());
        p.setAvailable(req.isAvailable());
        p.setVerified(req.isVerified());
        if (req.getCategoryIds() != null) {
            p.setCategories(new HashSet<>(categoryRepository.findAllById(req.getCategoryIds())));
        }
        auditService.log(admin.getEmail(), "PROVIDER_UPDATED", "ServiceProvider", String.valueOf(id), p.getFullName());
        return ApiResponse.ok("Provider updated", toProviderDto(providerRepository.save(p)));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/admin/providers/{id}/availability")
    @Transactional
    public ApiResponse<Map<String, Object>> addAvailability(@PathVariable Long id,
                                                            @RequestBody Map<String, String> body) {
        ServiceProvider p = providerRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Provider not found"));
        LocalDate date = LocalDate.parse(body.get("date"));
        String slot = body.get("timeSlot");
        ProviderAvailability av = availabilityRepository
                .findByProviderIdAndAvailableDateAndTimeSlot(id, date, slot)
                .orElseGet(() -> availabilityRepository.save(ProviderAvailability.builder()
                        .provider(p)
                        .availableDate(date)
                        .timeSlot(slot)
                        .booked(false)
                        .build()));
        return ApiResponse.ok("Availability slot saved", Map.of(
                "id", av.getId(),
                "date", av.getAvailableDate().toString(),
                "timeSlot", av.getTimeSlot(),
                "booked", av.isBooked()
        ));
    }

    private Map<String, Object> toProviderDto(ServiceProvider p) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", p.getId());
        m.put("fullName", p.getFullName());
        m.put("email", p.getEmail());
        m.put("phone", p.getPhone());
        m.put("bio", p.getBio());
        m.put("experienceYears", p.getExperienceYears());
        m.put("city", p.getCity());
        m.put("avatarUrl", p.getAvatarUrl());
        m.put("available", p.isAvailable());
        m.put("verified", p.isVerified());
        m.put("averageRating", p.getAverageRating());
        m.put("completedJobs", p.getCompletedJobs());
        m.put("categories", p.getCategories().stream().map(c -> Map.of("id", c.getId(), "name", c.getName())).toList());
        return m;
    }

    @Data
    public static class ProviderRequest {
        @NotBlank private String fullName;
        @NotBlank @Email private String email;
        @NotBlank private String phone;
        private String bio;
        private int experienceYears = 1;
        @NotBlank private String city;
        private String avatarUrl;
        private boolean available = true;
        private boolean verified = true;
        private List<Long> categoryIds;
    }
}
