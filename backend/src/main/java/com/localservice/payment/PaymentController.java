package com.localservice.payment;

import com.localservice.common.ApiResponse;
import com.localservice.common.PageResponse;
import com.localservice.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequiredArgsConstructor
public class PaymentController {

    private final RazorpayService razorpayService;
    private final PaymentRepository paymentRepository;
    private final RefundRepository refundRepository;

    @PostMapping("/payments/create-order/{bookingId}")
    public ApiResponse<Map<String, Object>> createOrder(@PathVariable Long bookingId,
                                                        @AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok("Razorpay order created", razorpayService.createOrder(bookingId, user));
    }

    @PostMapping("/payments/verify")
    public ApiResponse<Map<String, Object>> verifyPayment(@RequestBody Map<String, String> body,
                                                          @AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok("Payment verified", razorpayService.verifyPaymentSignature(
                body.get("razorpayOrderId"),
                body.get("razorpayPaymentId"),
                body.get("razorpaySignature"),
                body.get("paymentMethod"),
                user
        ));
    }

    @PostMapping("/payments/pay-after-service/{bookingId}")
    public ApiResponse<Map<String, Object>> payAfterService(@PathVariable Long bookingId,
                                                            @AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok("Booking confirmed with Pay After Service", razorpayService.confirmPayAfterService(bookingId, user));
    }

    @PostMapping("/payments/failure")
    public ApiResponse<Void> recordFailure(@RequestBody Map<String, String> body,
                                           @AuthenticationPrincipal CustomUserDetails user) {
        razorpayService.recordPaymentFailure(body.get("razorpayOrderId"), body.get("reason"), user);
        return ApiResponse.ok("Failure recorded", null);
    }

    @PostMapping("/payments/webhook")
    public ApiResponse<Void> webhook(@RequestBody String rawBody,
                                     @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature) {
        razorpayService.handleWebhook(rawBody, signature);
        return ApiResponse.ok("Webhook processed", null);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/payments")
    public ApiResponse<PageResponse<Map<String, Object>>> adminPayments(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        var res = paymentRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(page, size))
                .map(razorpayService::toPaymentDto);
        return ApiResponse.ok(PageResponse.from(res));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/refunds")
    public ApiResponse<PageResponse<Map<String, Object>>> adminRefunds(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        var res = refundRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(page, size))
                .map(razorpayService::toRefundDto);
        return ApiResponse.ok(PageResponse.from(res));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/admin/refunds/{id}/process")
    public ApiResponse<Map<String, Object>> processRefund(@PathVariable Long id,
                                                          @RequestBody Map<String, String> body,
                                                          @AuthenticationPrincipal CustomUserDetails admin) {
        return ApiResponse.ok("Refund updated", razorpayService.processRefund(
                id, body.getOrDefault("action", "APPROVE"), body.get("remarks"), admin));
    }
}
