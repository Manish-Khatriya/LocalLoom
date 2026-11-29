package com.localservice.catalog;

import com.localservice.audit.AuditService;
import com.localservice.common.ApiResponse;
import com.localservice.common.PageResponse;
import com.localservice.exception.ApiException;
import com.localservice.security.CustomUserDetails;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

@RestController
@RequiredArgsConstructor
public class CatalogController {

    private final ServiceCategoryRepository categoryRepository;
    private final ServiceItemRepository serviceItemRepository;
    private final CouponRepository couponRepository;
    private final AuditService auditService;

    // ===================== PUBLIC CATALOG =====================

    @GetMapping("/categories")
    public ApiResponse<List<ServiceCategory>> listCategories() {
        return ApiResponse.ok(categoryRepository.findByActiveTrueOrderByDisplayOrderAscNameAsc());
    }

    @GetMapping("/services")
    public ApiResponse<PageResponse<Map<String, Object>>> listServices(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String categorySlug,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "popular") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        Sort s = switch (sort) {
            case "price_asc" -> Sort.by("basePrice").ascending();
            case "price_desc" -> Sort.by("basePrice").descending();
            case "rating" -> Sort.by("averageRating").descending();
            default -> Sort.by("popular").descending().and(Sort.by("reviewCount").descending());
        };
        String query = (q == null || q.isBlank()) ? null : q.trim();
        String slug = (categorySlug == null || categorySlug.isBlank()) ? null : categorySlug.trim();
        Page<Map<String, Object>> res = serviceItemRepository
                .search(true, categoryId, slug, query, PageRequest.of(page, size, s))
                .map(this::toServiceDto);
        return ApiResponse.ok(PageResponse.from(res));
    }

    @GetMapping("/services/popular")
    public ApiResponse<List<Map<String, Object>>> popularServices() {
        return ApiResponse.ok(serviceItemRepository.findByActiveTrueAndPopularTrueOrderByReviewCountDesc()
                .stream().map(this::toServiceDto).toList());
    }

    @GetMapping("/services/{idOrSlug}")
    public ApiResponse<Map<String, Object>> getService(@PathVariable String idOrSlug) {
        ServiceItem item;
        if (idOrSlug.matches("\\d+")) {
            item = serviceItemRepository.findById(Long.parseLong(idOrSlug))
                    .orElseThrow(() -> ApiException.notFound("Service not found"));
        } else {
            item = serviceItemRepository.findBySlug(idOrSlug)
                    .orElseThrow(() -> ApiException.notFound("Service not found"));
        }
        return ApiResponse.ok(toServiceDto(item));
    }

    @PostMapping("/coupons/validate")
    public ApiResponse<Map<String, Object>> validateCoupon(@RequestBody Map<String, Object> body) {
        String code = String.valueOf(body.getOrDefault("code", "")).trim();
        BigDecimal orderAmount = new BigDecimal(String.valueOf(body.getOrDefault("amount", "0")));
        Coupon coupon = couponRepository.findByCodeIgnoreCase(code)
                .orElseThrow(() -> ApiException.badRequest("Invalid coupon code"));

        Instant now = Instant.now();
        if (!coupon.isActive() || now.isBefore(coupon.getValidFrom()) || now.isAfter(coupon.getValidUntil())) {
            throw ApiException.badRequest("This coupon is expired or inactive");
        }
        if (coupon.getUsageLimit() != null && coupon.getUsedCount() >= coupon.getUsageLimit()) {
            throw ApiException.badRequest("Coupon usage limit has been reached");
        }
        if (orderAmount.compareTo(coupon.getMinOrderAmount()) < 0) {
            throw ApiException.badRequest("Minimum order amount for this coupon is Rs. " + coupon.getMinOrderAmount());
        }

        BigDecimal discount = computeDiscount(coupon, orderAmount);
        return ApiResponse.ok("Coupon applied", Map.of(
                "code", coupon.getCode(),
                "description", coupon.getDescription() != null ? coupon.getDescription() : "",
                "discountAmount", discount
        ));
    }

    public static BigDecimal computeDiscount(Coupon coupon, BigDecimal baseAmount) {
        BigDecimal discount;
        if ("PERCENTAGE".equalsIgnoreCase(coupon.getDiscountType())) {
            discount = baseAmount.multiply(coupon.getDiscountValue())
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            if (coupon.getMaxDiscountAmount() != null && discount.compareTo(coupon.getMaxDiscountAmount()) > 0) {
                discount = coupon.getMaxDiscountAmount();
            }
        } else {
            discount = coupon.getDiscountValue();
        }
        return discount.min(baseAmount).max(BigDecimal.ZERO);
    }

    // ===================== ADMIN CATEGORIES =====================

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/categories")
    public ApiResponse<List<ServiceCategory>> adminCategories() {
        return ApiResponse.ok(categoryRepository.findAll(Sort.by("displayOrder").ascending()));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/admin/categories")
    @Transactional
    public ApiResponse<ServiceCategory> createCategory(@Valid @RequestBody CategoryRequest req,
                                                       @AuthenticationPrincipal CustomUserDetails admin) {
        String slug = toSlug(req.getSlug() != null && !req.getSlug().isBlank() ? req.getSlug() : req.getName());
        ServiceCategory cat = categoryRepository.save(ServiceCategory.builder()
                .name(req.getName().trim())
                .slug(slug)
                .description(req.getDescription())
                .iconName(req.getIconName() != null ? req.getIconName() : "Wrench")
                .imageUrl(req.getImageUrl())
                .displayOrder(req.getDisplayOrder())
                .active(req.isActive())
                .build());
        auditService.log(admin.getEmail(), "CATEGORY_CREATED", "ServiceCategory", String.valueOf(cat.getId()), cat.getName());
        return ApiResponse.ok("Category created", cat);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/admin/categories/{id}")
    @Transactional
    public ApiResponse<ServiceCategory> updateCategory(@PathVariable Long id,
                                                       @Valid @RequestBody CategoryRequest req,
                                                       @AuthenticationPrincipal CustomUserDetails admin) {
        ServiceCategory cat = categoryRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Category not found"));
        cat.setName(req.getName().trim());
        if (req.getSlug() != null && !req.getSlug().isBlank()) cat.setSlug(toSlug(req.getSlug()));
        cat.setDescription(req.getDescription());
        if (req.getIconName() != null) cat.setIconName(req.getIconName());
        cat.setImageUrl(req.getImageUrl());
        cat.setDisplayOrder(req.getDisplayOrder());
        cat.setActive(req.isActive());
        auditService.log(admin.getEmail(), "CATEGORY_UPDATED", "ServiceCategory", String.valueOf(id), cat.getName());
        return ApiResponse.ok("Category updated", categoryRepository.save(cat));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/admin/categories/{id}")
    @Transactional
    public ApiResponse<Void> deleteCategory(@PathVariable Long id, @AuthenticationPrincipal CustomUserDetails admin) {
        ServiceCategory cat = categoryRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Category not found"));
        cat.setActive(false);
        categoryRepository.save(cat);
        auditService.log(admin.getEmail(), "CATEGORY_DEACTIVATED", "ServiceCategory", String.valueOf(id), cat.getName());
        return ApiResponse.ok("Category deactivated", null);
    }

    // ===================== ADMIN SERVICES =====================

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/services")
    public ApiResponse<PageResponse<Map<String, Object>>> adminServices(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        String query = (q == null || q.isBlank()) ? null : q.trim();
        Page<Map<String, Object>> res = serviceItemRepository
                .search(false, categoryId, null, query, PageRequest.of(page, size, Sort.by("createdAt").descending()))
                .map(this::toServiceDto);
        return ApiResponse.ok(PageResponse.from(res));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/admin/services")
    @Transactional
    public ApiResponse<Map<String, Object>> createService(@Valid @RequestBody ServiceRequest req,
                                                          @AuthenticationPrincipal CustomUserDetails admin) {
        ServiceCategory cat = categoryRepository.findById(req.getCategoryId())
                .orElseThrow(() -> ApiException.notFound("Category not found"));
        ServiceItem item = serviceItemRepository.save(ServiceItem.builder()
                .category(cat)
                .name(req.getName().trim())
                .slug(toSlug(req.getName()) + "-" + (System.currentTimeMillis() % 10000))
                .shortDescription(req.getShortDescription())
                .description(req.getDescription())
                .basePrice(req.getBasePrice())
                .taxRate(req.getTaxRate() != null ? req.getTaxRate() : new BigDecimal("18.00"))
                .durationMinutes(req.getDurationMinutes() > 0 ? req.getDurationMinutes() : 60)
                .imageUrl(req.getImageUrl())
                .highlights(req.getHighlights())
                .popular(req.isPopular())
                .active(req.isActive())
                .build());
        auditService.log(admin.getEmail(), "SERVICE_CREATED", "ServiceItem", String.valueOf(item.getId()), item.getName());
        return ApiResponse.ok("Service created", toServiceDto(item));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/admin/services/{id}")
    @Transactional
    public ApiResponse<Map<String, Object>> updateService(@PathVariable Long id,
                                                          @Valid @RequestBody ServiceRequest req,
                                                          @AuthenticationPrincipal CustomUserDetails admin) {
        ServiceItem item = serviceItemRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Service not found"));
        ServiceCategory cat = categoryRepository.findById(req.getCategoryId())
                .orElseThrow(() -> ApiException.notFound("Category not found"));
        item.setCategory(cat);
        item.setName(req.getName().trim());
        item.setShortDescription(req.getShortDescription());
        item.setDescription(req.getDescription());
        item.setBasePrice(req.getBasePrice());
        if (req.getTaxRate() != null) item.setTaxRate(req.getTaxRate());
        if (req.getDurationMinutes() > 0) item.setDurationMinutes(req.getDurationMinutes());
        item.setImageUrl(req.getImageUrl());
        item.setHighlights(req.getHighlights());
        item.setPopular(req.isPopular());
        item.setActive(req.isActive());
        auditService.log(admin.getEmail(), "SERVICE_UPDATED", "ServiceItem", String.valueOf(id), item.getName());
        return ApiResponse.ok("Service updated", toServiceDto(serviceItemRepository.save(item)));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/admin/services/{id}")
    @Transactional
    public ApiResponse<Void> deleteService(@PathVariable Long id, @AuthenticationPrincipal CustomUserDetails admin) {
        ServiceItem item = serviceItemRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Service not found"));
        item.setActive(false);
        serviceItemRepository.save(item);
        auditService.log(admin.getEmail(), "SERVICE_DEACTIVATED", "ServiceItem", String.valueOf(id), item.getName());
        return ApiResponse.ok("Service deactivated", null);
    }

    // ===================== ADMIN COUPONS =====================

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/coupons")
    public ApiResponse<List<Coupon>> adminCoupons() {
        return ApiResponse.ok(couponRepository.findAll(Sort.by("createdAt").descending()));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/admin/coupons")
    @Transactional
    public ApiResponse<Coupon> createCoupon(@Valid @RequestBody CouponRequest req,
                                            @AuthenticationPrincipal CustomUserDetails admin) {
        String code = req.getCode().trim().toUpperCase();
        if (couponRepository.findByCodeIgnoreCase(code).isPresent()) {
            throw ApiException.conflict("Coupon code already exists");
        }
        Coupon c = couponRepository.save(Coupon.builder()
                .code(code)
                .description(req.getDescription())
                .discountType(req.getDiscountType().toUpperCase())
                .discountValue(req.getDiscountValue())
                .minOrderAmount(req.getMinOrderAmount() != null ? req.getMinOrderAmount() : BigDecimal.ZERO)
                .maxDiscountAmount(req.getMaxDiscountAmount())
                .usageLimit(req.getUsageLimit())
                .validFrom(req.getValidFrom() != null ? req.getValidFrom() : Instant.now())
                .validUntil(req.getValidUntil() != null ? req.getValidUntil() : Instant.now().plus(90, ChronoUnit.DAYS))
                .active(req.isActive())
                .build());
        auditService.log(admin.getEmail(), "COUPON_CREATED", "Coupon", String.valueOf(c.getId()), c.getCode());
        return ApiResponse.ok("Coupon created", c);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/admin/coupons/{id}")
    @Transactional
    public ApiResponse<Coupon> updateCoupon(@PathVariable Long id, @Valid @RequestBody CouponRequest req,
                                            @AuthenticationPrincipal CustomUserDetails admin) {
        Coupon c = couponRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Coupon not found"));
        c.setDescription(req.getDescription());
        c.setDiscountType(req.getDiscountType().toUpperCase());
        c.setDiscountValue(req.getDiscountValue());
        c.setMinOrderAmount(req.getMinOrderAmount() != null ? req.getMinOrderAmount() : BigDecimal.ZERO);
        c.setMaxDiscountAmount(req.getMaxDiscountAmount());
        c.setUsageLimit(req.getUsageLimit());
        if (req.getValidFrom() != null) c.setValidFrom(req.getValidFrom());
        if (req.getValidUntil() != null) c.setValidUntil(req.getValidUntil());
        c.setActive(req.isActive());
        auditService.log(admin.getEmail(), "COUPON_UPDATED", "Coupon", String.valueOf(id), c.getCode());
        return ApiResponse.ok("Coupon updated", couponRepository.save(c));
    }

    private Map<String, Object> toServiceDto(ServiceItem s) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", s.getId());
        m.put("name", s.getName());
        m.put("slug", s.getSlug());
        m.put("shortDescription", s.getShortDescription());
        m.put("description", s.getDescription());
        m.put("basePrice", s.getBasePrice());
        m.put("taxRate", s.getTaxRate());
        m.put("durationMinutes", s.getDurationMinutes());
        m.put("imageUrl", s.getImageUrl());
        m.put("highlights", s.getHighlights() != null && !s.getHighlights().isBlank()
                ? Arrays.asList(s.getHighlights().split("\\|")) : List.of());
        m.put("popular", s.isPopular());
        m.put("active", s.isActive());
        m.put("averageRating", s.getAverageRating());
        m.put("reviewCount", s.getReviewCount());
        m.put("categoryId", s.getCategory().getId());
        m.put("categoryName", s.getCategory().getName());
        m.put("categorySlug", s.getCategory().getSlug());
        return m;
    }

    private String toSlug(String input) {
        return input.toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
    }

    @Data
    public static class CategoryRequest {
        @NotBlank private String name;
        private String slug;
        private String description;
        private String iconName;
        private String imageUrl;
        private int displayOrder;
        private boolean active = true;
    }

    @Data
    public static class ServiceRequest {
        @NotNull private Long categoryId;
        @NotBlank private String name;
        private String shortDescription;
        private String description;
        @NotNull @DecimalMin("1.00") private BigDecimal basePrice;
        private BigDecimal taxRate;
        private int durationMinutes = 60;
        private String imageUrl;
        private String highlights;
        private boolean popular;
        private boolean active = true;
    }

    @Data
    public static class CouponRequest {
        @NotBlank private String code;
        private String description;
        @NotBlank private String discountType;
        @NotNull @DecimalMin("1.00") private BigDecimal discountValue;
        private BigDecimal minOrderAmount;
        private BigDecimal maxDiscountAmount;
        private Integer usageLimit;
        private Instant validFrom;
        private Instant validUntil;
        private boolean active = true;
    }
}
