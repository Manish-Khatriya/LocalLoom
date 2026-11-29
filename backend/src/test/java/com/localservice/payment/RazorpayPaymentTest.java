package com.localservice.payment;

import com.localservice.booking.*;
import com.localservice.catalog.*;
import com.localservice.invoice.Invoice;
import com.localservice.invoice.InvoiceRepository;
import com.localservice.invoice.InvoiceService;
import com.localservice.security.CustomUserDetails;
import com.localservice.user.User;
import com.localservice.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class RazorpayPaymentTest {

    @Autowired ServiceCategoryRepository categoryRepository;
    @Autowired ServiceItemRepository serviceRepository;
    @Autowired UserRepository userRepository;
    @Autowired BookingService bookingService;
    @Autowired BookingRepository bookingRepository;
    @Autowired PaymentRepository paymentRepository;
    @Autowired RazorpayService razorpayService;
    @Autowired InvoiceRepository invoiceRepository;
    @Autowired InvoiceService invoiceService;

    private User customer;
    private User otherCustomer;
    private ServiceItem service;

    @BeforeEach
    void setup() {
        customer = userRepository.findByEmailIgnoreCase("customer@localservice.com").orElseThrow();
        otherCustomer = userRepository.findByEmailIgnoreCase("rohit.provider@localservice.com").orElseThrow();
        ServiceCategory cat = categoryRepository.save(ServiceCategory.builder()
                .name("Test AC " + System.nanoTime())
                .slug("test-ac-" + System.nanoTime())
                .active(true).build());
        service = serviceRepository.save(ServiceItem.builder()
                .category(cat)
                .name("AC Test Service")
                .slug("ac-test-" + System.nanoTime())
                .basePrice(new BigDecimal("500.00"))
                .taxRate(new BigDecimal("18.00"))
                .active(true).build());
    }

    @Test
    void paymentVerificationWebhookIdempotencyCancellationAndInvoiceOwnership() {
        BookingService.CreateBookingRequest req = new BookingService.CreateBookingRequest();
        req.setServiceId(service.getId());
        req.setCustomAddress("123 Main Street, Mumbai");
        req.setAppointmentDate(LocalDate.now().plusDays(3));
        req.setTimeSlot("11:00 AM - 01:00 PM");
        req.setTermsAccepted(true);

        Map<String, Object> created = bookingService.createBooking(customer.getId(), req);
        Long bookingId = ((Number) created.get("id")).longValue();
        Booking booking = bookingRepository.findById(bookingId).orElseThrow();
        assertThat(booking.getStatus()).isEqualTo(BookingStatus.PENDING_PAYMENT);

        // Create payment record matching a Razorpay order
        String orderId = "order_test_" + System.nanoTime();
        String payId = "pay_test_" + System.nanoTime();
        paymentRepository.save(Payment.builder()
                .booking(booking)
                .razorpayOrderId(orderId)
                .amount(booking.getTotalAmount())
                .currency("INR")
                .status("CREATED")
                .build());

        CustomUserDetails custDetails = new CustomUserDetails(customer);
        CustomUserDetails otherDetails = new CustomUserDetails(otherCustomer);

        // Invalid signature must fail
        assertThatThrownBy(() -> razorpayService.verifyPaymentSignature(orderId, payId, "bad_sig", "UPI", custDetails))
                .hasMessageContaining("signature");

        // Reset status to PENDING_PAYMENT for valid verification test
        booking.setStatus(BookingStatus.PENDING_PAYMENT);
        bookingRepository.save(booking);
        Payment p = paymentRepository.findByRazorpayOrderId(orderId).orElseThrow();
        p.setStatus("CREATED");
        paymentRepository.save(p);

        // Valid HMAC signature must confirm booking and generate invoice
        String validSig = RazorpayService.hmacSha256Hex(orderId + "|" + payId, "unit_test_rzp_secret");
        Map<String, Object> verified = razorpayService.verifyPaymentSignature(orderId, payId, validSig, "UPI", custDetails);
        assertThat(verified.get("status")).isEqualTo("CAPTURED");
        assertThat(bookingRepository.findById(bookingId).orElseThrow().getStatus()).isEqualTo(BookingStatus.CONFIRMED);

        // Idempotent webhook call with valid webhook signature
        String webhookBody = "{\"event\":\"payment.captured\",\"payload\":{\"payment\":{\"entity\":{\"order_id\":\""
                + orderId + "\",\"id\":\"" + payId + "\",\"method\":\"upi\"}}}}";
        String webhookSig = RazorpayService.hmacSha256Hex(webhookBody, "unit_test_webhook_secret");
        razorpayService.handleWebhook(webhookBody, webhookSig);
        assertThat(paymentRepository.findByRazorpayOrderId(orderId).orElseThrow().isWebhookVerified()).isTrue();

        // Invoice ownership check: customer can download PDF, another user is forbidden
        Invoice inv = invoiceService.getAuthorizedInvoiceByBooking(bookingId, custDetails);
        byte[] pdf = invoiceService.generatePdf(inv);
        assertThat(pdf.length).isGreaterThan(500);

        assertThatThrownBy(() -> invoiceService.getAuthorizedInvoiceByBooking(bookingId, otherDetails))
                .hasMessageContaining("not authorized");

        // Cancellation > 24h before appointment -> full refund eligible (REFUND_PENDING)
        Map<String, Object> cancelled = bookingService.cancelBooking(bookingId, "Plans changed", custDetails);
        assertThat(cancelled.get("status")).isEqualTo("REFUND_PENDING");
    }
}
