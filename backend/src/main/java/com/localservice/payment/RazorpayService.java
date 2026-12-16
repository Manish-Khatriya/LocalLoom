package com.localservice.payment;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.localservice.audit.AuditService;
import com.localservice.booking.Booking;
import com.localservice.booking.BookingRepository;
import com.localservice.booking.BookingService;
import com.localservice.booking.BookingStatus;
import com.localservice.config.AppProperties;
import com.localservice.exception.ApiException;
import com.localservice.notification.NotificationService;
import com.localservice.security.CustomUserDetails;
import com.localservice.user.User;
import com.localservice.user.UserRepository;
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.json.JSONObject;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class RazorpayService {

    private final AppProperties appProperties;
    private final PaymentRepository paymentRepository;
    private final RefundRepository refundRepository;
    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final BookingService bookingService;
    private final NotificationService notificationService;
    private final AuditService auditService;
    private final ObjectMapper objectMapper;

    @Transactional
    public Map<String, Object> createOrder(Long bookingId, CustomUserDetails user) {
        Booking booking = bookingService.getAuthorizedBooking(bookingId, user);
        if (booking.getStatus() != BookingStatus.PENDING_PAYMENT && booking.getStatus() != BookingStatus.PAYMENT_FAILED) {
            throw ApiException.badRequest("Payment is already completed or booking is no longer payable");
        }

        String keyId = appProperties.getRazorpay().getKeyId();
        String keySecret = appProperties.getRazorpay().getKeySecret();
        if (keyId == null || keyId.isBlank() || keySecret == null || keySecret.isBlank()) {
            throw ApiException.badRequest(
                    "Razorpay Test Mode credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured in environment variables.");
        }

        int amountPaise = booking.getTotalAmount().multiply(BigDecimal.valueOf(100)).intValueExact();

        try {
            RazorpayClient client = new RazorpayClient(keyId, keySecret);
            JSONObject orderReq = new JSONObject();
            orderReq.put("amount", amountPaise);
            orderReq.put("currency", "INR");
            orderReq.put("receipt", booking.getBookingCode());
            orderReq.put("notes", new JSONObject(Map.of(
                    "bookingId", String.valueOf(booking.getId()),
                    "bookingCode", booking.getBookingCode()
            )));

            Order rzpOrder = client.orders.create(orderReq);
            String rzpOrderId = rzpOrder.get("id");

            Payment payment = paymentRepository.save(Payment.builder()
                    .booking(booking)
                    .razorpayOrderId(rzpOrderId)
                    .amount(booking.getTotalAmount())
                    .currency("INR")
                    .status("CREATED")
                    .webhookVerified(false)
                    .build());

            Map<String, Object> res = new LinkedHashMap<>();
            res.put("paymentDbId", payment.getId());
            res.put("razorpayKeyId", keyId); // Only public Key ID exposed!
            res.put("razorpayOrderId", rzpOrderId);
            res.put("amount", amountPaise);
            res.put("displayAmount", booking.getTotalAmount());
            res.put("currency", "INR");
            res.put("mode", appProperties.getRazorpay().getMode());
            res.put("bookingId", booking.getId());
            res.put("bookingCode", booking.getBookingCode());
            res.put("customerName", booking.getCustomer().getFullName());
            res.put("customerEmail", booking.getCustomer().getEmail());
            res.put("customerPhone", booking.getContactPhone());
            return res;
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("Failed to create Razorpay order for booking {}", booking.getBookingCode(), ex);
            throw ApiException.badRequest("Could not create Razorpay payment order: " + ex.getMessage());
        }
    }

    @Transactional
    public Map<String, Object> verifyPaymentSignature(String orderId, String paymentId, String signature,
                                                      String paymentMethod, CustomUserDetails user) {
        Payment payment = paymentRepository.findByRazorpayOrderId(orderId)
                .orElseThrow(() -> ApiException.notFound("Payment order not found"));

        Booking booking = payment.getBooking();
        if (!user.isAdmin() && !booking.getCustomer().getId().equals(user.getId())) {
            throw ApiException.forbidden("You are not authorized to verify this payment");
        }

        // Idempotent handling if already captured
        if ("CAPTURED".equals(payment.getStatus())) {
            return Map.of("verified", true, "bookingId", booking.getId(), "bookingCode", booking.getBookingCode(), "status", "CAPTURED");
        }

        String secret = appProperties.getRazorpay().getKeySecret();
        if (secret == null || secret.isBlank()) {
            throw ApiException.badRequest("Razorpay secret key is not configured on the backend");
        }

        String payload = orderId + "|" + paymentId;
        String expected = hmacSha256Hex(payload, secret);
        if (!constantTimeEquals(expected, signature)) {
            payment.setStatus("FAILED");
            payment.setFailureReason("Signature verification failed");
            paymentRepository.save(payment);
            bookingService.markPaymentFailed(booking, "Signature verification mismatch");
            throw ApiException.badRequest("Payment signature verification failed");
        }

        payment.setRazorpayPaymentId(paymentId);
        payment.setRazorpaySignature(signature);
        payment.setPaymentMethod(paymentMethod != null ? paymentMethod : "Razorpay");
        payment.setStatus("CAPTURED");
        paymentRepository.save(payment);

        bookingService.confirmBookingAfterVerifiedPayment(booking, paymentId);
        auditService.log(user.getEmail(), "PAYMENT_VERIFIED", "Payment", paymentId,
                "Booking " + booking.getBookingCode() + " Rs. " + payment.getAmount());

        return Map.of(
                "verified", true,
                "bookingId", booking.getId(),
                "bookingCode", booking.getBookingCode(),
                "paymentId", paymentId,
                "status", "CAPTURED"
        );
    }

    @Transactional
    public Map<String, Object> confirmPayAfterService(Long bookingId, CustomUserDetails user) {
        Booking booking = bookingService.getAuthorizedBooking(bookingId, user);
        if (booking.getStatus() != BookingStatus.PENDING_PAYMENT && booking.getStatus() != BookingStatus.PAYMENT_FAILED) {
            throw ApiException.badRequest("Booking is already confirmed or cannot change payment method");
        }

        String codRef = "COD-" + booking.getBookingCode();
        Payment payment = paymentRepository.findByRazorpayOrderId(codRef).orElseGet(() ->
                paymentRepository.save(Payment.builder()
                        .booking(booking)
                        .razorpayOrderId(codRef)
                        .amount(booking.getTotalAmount())
                        .currency("INR")
                        .paymentMethod("PAY_AFTER_SERVICE")
                        .status("PAY_ON_DELIVERY")
                        .webhookVerified(false)
                        .build())
        );

        bookingService.confirmBookingAfterVerifiedPayment(booking, codRef);
        auditService.log(user.getEmail(), "BOOKING_CONFIRMED_COD", "Payment", codRef,
                "Booking " + booking.getBookingCode() + " confirmed with Pay After Service (Rs. " + payment.getAmount() + ")");

        return Map.of(
                "confirmed", true,
                "bookingId", booking.getId(),
                "bookingCode", booking.getBookingCode(),
                "paymentMethod", "PAY_AFTER_SERVICE",
                "status", "PAY_ON_DELIVERY"
        );
    }

    @Transactional
    public void recordPaymentFailure(String orderId, String reason, CustomUserDetails user) {
        paymentRepository.findByRazorpayOrderId(orderId).ifPresent(payment -> {
            if (!user.isAdmin() && !payment.getBooking().getCustomer().getId().equals(user.getId())) {
                throw ApiException.forbidden("Not authorized");
            }
            if (!"CAPTURED".equals(payment.getStatus())) {
                payment.setStatus("FAILED");
                payment.setFailureReason(reason != null ? reason : "Payment cancelled or failed");
                paymentRepository.save(payment);
                bookingService.markPaymentFailed(payment.getBooking(), payment.getFailureReason());
            }
        });
    }

    @Transactional
    public void handleWebhook(String rawBody, String signatureHeader) {
        String webhookSecret = appProperties.getRazorpay().getWebhookSecret();
        if (webhookSecret == null || webhookSecret.isBlank()) {
            throw ApiException.badRequest("RAZORPAY_WEBHOOK_SECRET is not configured");
        }
        if (signatureHeader == null || signatureHeader.isBlank()) {
            throw ApiException.unauthorized("Missing X-Razorpay-Signature header");
        }
        String expected = hmacSha256Hex(rawBody, webhookSecret);
        if (!constantTimeEquals(expected, signatureHeader)) {
            throw ApiException.unauthorized("Invalid Razorpay webhook signature");
        }

        try {
            JsonNode root = objectMapper.readTree(rawBody);
            String event = root.path("event").asText();
            JsonNode entity = root.path("payload").path("payment").path("entity");
            String orderId = entity.path("order_id").asText();
            String paymentId = entity.path("id").asText();
            String method = entity.path("method").asText("Razorpay");

            if ("payment.captured".equals(event) || "order.paid".equals(event)) {
                paymentRepository.findByRazorpayOrderId(orderId).ifPresent(payment -> {
                    if (!"CAPTURED".equals(payment.getStatus())) {
                        payment.setRazorpayPaymentId(paymentId);
                        payment.setPaymentMethod(method);
                        payment.setStatus("CAPTURED");
                    }
                    payment.setWebhookVerified(true);
                    paymentRepository.save(payment);
                    bookingService.confirmBookingAfterVerifiedPayment(payment.getBooking(), paymentId);
                });
            } else if ("payment.failed".equals(event)) {
                paymentRepository.findByRazorpayOrderId(orderId).ifPresent(payment -> {
                    if (!"CAPTURED".equals(payment.getStatus())) {
                        payment.setStatus("FAILED");
                        payment.setFailureReason(entity.path("error_description").asText("Webhook reported failure"));
                        paymentRepository.save(payment);
                        bookingService.markPaymentFailed(payment.getBooking(), payment.getFailureReason());
                    }
                });
            }
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("Failed processing Razorpay webhook payload", ex);
            throw ApiException.badRequest("Malformed webhook payload");
        }
    }

    @Transactional
    public Map<String, Object> processRefund(Long refundId, String action, String remarks, CustomUserDetails admin) {
        Refund refund = refundRepository.findById(refundId)
                .orElseThrow(() -> ApiException.notFound("Refund request not found"));
        if ("PROCESSED".equals(refund.getStatus())) {
            return toRefundDto(refund);
        }

        User adminUser = userRepository.findById(admin.getId()).orElseThrow();

        if ("REJECT".equalsIgnoreCase(action)) {
            refund.setStatus("REJECTED");
            refund.setAdminRemarks(remarks);
            refund.setProcessedBy(adminUser);
            refund.setProcessedAt(Instant.now());
            refundRepository.save(refund);
            auditService.log(admin.getEmail(), "REFUND_REJECTED", "Refund", String.valueOf(refundId), remarks);
            return toRefundDto(refund);
        }

        // Attempt official Razorpay refund if credentials & payment ID exist
        String keyId = appProperties.getRazorpay().getKeyId();
        String keySecret = appProperties.getRazorpay().getKeySecret();
        String rzpPayId = refund.getPayment().getRazorpayPaymentId();
        if (keyId != null && !keyId.isBlank() && keySecret != null && !keySecret.isBlank()
                && rzpPayId != null && !rzpPayId.isBlank()) {
            try {
                RazorpayClient client = new RazorpayClient(keyId, keySecret);
                JSONObject req = new JSONObject();
                req.put("amount", refund.getAmount().multiply(BigDecimal.valueOf(100)).intValueExact());
                com.razorpay.Refund rzpRefund = client.payments.refund(rzpPayId, req);
                refund.setRazorpayRefundId(rzpRefund.get("id"));
            } catch (Exception ex) {
                log.error("Razorpay refund API call failed for payment {}", rzpPayId, ex);
                throw ApiException.badRequest("Razorpay gateway refund failed: " + ex.getMessage());
            }
        } else {
            throw ApiException.badRequest("Cannot complete gateway refund without valid Razorpay credentials and captured payment ID");
        }

        refund.setStatus("PROCESSED");
        refund.setAdminRemarks(remarks != null ? remarks : "Refund processed via Razorpay");
        refund.setProcessedBy(adminUser);
        refund.setProcessedAt(Instant.now());
        refundRepository.save(refund);

        Booking booking = refund.getBooking();
        booking.setStatus(BookingStatus.REFUNDED);
        bookingRepository.save(booking);
        bookingService.recordHistory(booking, BookingStatus.REFUNDED,
                "Refund of Rs. " + refund.getAmount() + " processed (" + refund.getRazorpayRefundId() + ")", admin.getEmail());

        notificationService.create(booking.getCustomer(),
                "Refund Processed — " + booking.getBookingCode(),
                "Your refund of Rs. " + refund.getAmount() + " has been processed.",
                "REFUND", booking.getBookingCode());

        auditService.log(admin.getEmail(), "REFUND_PROCESSED", "Refund", String.valueOf(refundId),
                "Rs. " + refund.getAmount() + " Ref: " + refund.getRazorpayRefundId());
        return toRefundDto(refund);
    }

    public Map<String, Object> toPaymentDto(Payment p) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", p.getId());
        m.put("bookingId", p.getBooking().getId());
        m.put("bookingCode", p.getBooking().getBookingCode());
        m.put("customerName", p.getBooking().getCustomer().getFullName());
        m.put("serviceName", p.getBooking().getService().getName());
        m.put("razorpayOrderId", p.getRazorpayOrderId());
        m.put("razorpayPaymentId", p.getRazorpayPaymentId());
        m.put("amount", p.getAmount());
        m.put("currency", p.getCurrency());
        m.put("paymentMethod", p.getPaymentMethod());
        m.put("status", p.getStatus());
        m.put("webhookVerified", p.isWebhookVerified());
        m.put("failureReason", p.getFailureReason());
        m.put("createdAt", p.getCreatedAt() != null ? p.getCreatedAt().toString() : "");
        return m;
    }

    public Map<String, Object> toRefundDto(Refund r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("bookingId", r.getBooking().getId());
        m.put("bookingCode", r.getBooking().getBookingCode());
        m.put("customerName", r.getBooking().getCustomer().getFullName());
        m.put("paymentId", r.getPayment().getId());
        m.put("razorpayRefundId", r.getRazorpayRefundId());
        m.put("amount", r.getAmount());
        m.put("status", r.getStatus());
        m.put("adminRemarks", r.getAdminRemarks());
        m.put("processedAt", r.getProcessedAt() != null ? r.getProcessedAt().toString() : "");
        m.put("createdAt", r.getCreatedAt() != null ? r.getCreatedAt().toString() : "");
        return m;
    }

    public static String hmacSha256Hex(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("HMAC-SHA256 calculation failed", e);
        }
    }

    private static boolean constantTimeEquals(String a, String b) {
        if (a == null || b == null) return false;
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }
}
