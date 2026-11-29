package com.localservice.invoice;

import com.localservice.common.ApiResponse;
import com.localservice.common.PageResponse;
import com.localservice.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class InvoiceController {

    private final InvoiceRepository invoiceRepository;
    private final InvoiceService invoiceService;

    @GetMapping("/invoices")
    public ApiResponse<List<Map<String, Object>>> myInvoices(@AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok(invoiceRepository.findByCustomerIdOrderByIssuedAtDesc(user.getId())
                .stream().map(invoiceService::toDto).toList());
    }

    @GetMapping("/invoices/booking/{bookingId}")
    public ApiResponse<Map<String, Object>> getByBooking(@PathVariable Long bookingId,
                                                         @AuthenticationPrincipal CustomUserDetails user) {
        Invoice inv = invoiceService.getAuthorizedInvoiceByBooking(bookingId, user);
        return ApiResponse.ok(invoiceService.toDto(inv));
    }

    @GetMapping("/invoices/{id}/download")
    public ResponseEntity<byte[]> downloadPdf(@PathVariable Long id,
                                              @AuthenticationPrincipal CustomUserDetails user) {
        Invoice inv = invoiceService.getAuthorizedInvoiceById(id, user);
        byte[] pdf = invoiceService.generatePdf(inv);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDisposition(ContentDisposition.attachment()
                .filename(inv.getInvoiceNumber() + ".pdf").build());
        return ResponseEntity.ok().headers(headers).body(pdf);
    }

    @GetMapping("/invoices/booking/{bookingId}/download")
    public ResponseEntity<byte[]> downloadByBooking(@PathVariable Long bookingId,
                                                    @AuthenticationPrincipal CustomUserDetails user) {
        Invoice inv = invoiceService.getAuthorizedInvoiceByBooking(bookingId, user);
        byte[] pdf = invoiceService.generatePdf(inv);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDisposition(ContentDisposition.attachment()
                .filename(inv.getInvoiceNumber() + ".pdf").build());
        return ResponseEntity.ok().headers(headers).body(pdf);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/invoices")
    public ApiResponse<PageResponse<Map<String, Object>>> adminInvoices(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        var res = invoiceRepository.findAllByOrderByIssuedAtDesc(PageRequest.of(page, size))
                .map(invoiceService::toDto);
        return ApiResponse.ok(PageResponse.from(res));
    }
}
