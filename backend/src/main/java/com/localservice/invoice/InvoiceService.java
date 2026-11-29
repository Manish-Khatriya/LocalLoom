package com.localservice.invoice;

import com.localservice.booking.Booking;
import com.localservice.exception.ApiException;
import com.localservice.payment.Payment;
import com.localservice.payment.PaymentRepository;
import com.localservice.security.CustomUserDetails;
import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class InvoiceService {

    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;

    private static final Color NAVY = new Color(20, 43, 79);
    private static final Color ROYAL = new Color(37, 99, 235);
    private static final Color LIGHT_BG = new Color(248, 250, 252);
    private static final Color BORDER = new Color(226, 232, 240);
    private static final Color MUTED = new Color(100, 116, 139);

    @Transactional
    public Invoice ensureInvoiceForBooking(Booking booking, String paymentReference, String paymentStatus) {
        return invoiceRepository.findByBookingId(booking.getId()).orElseGet(() -> {
            String invNumber = "INV-" + booking.getBookingCode().replace("BK", "");
            return invoiceRepository.save(Invoice.builder()
                    .invoiceNumber(invNumber)
                    .booking(booking)
                    .customer(booking.getCustomer())
                    .subtotal(booking.getBaseAmount())
                    .taxAmount(booking.getTaxAmount())
                    .discountAmount(booking.getDiscountAmount())
                    .totalAmount(booking.getTotalAmount())
                    .paymentReference(paymentReference)
                    .paymentStatus(paymentStatus)
                    .build());
        });
    }

    public Invoice getAuthorizedInvoiceByBooking(Long bookingId, CustomUserDetails user) {
        Invoice invoice = invoiceRepository.findByBookingId(bookingId)
                .orElseThrow(() -> ApiException.notFound("Invoice not generated yet for this booking"));
        if (!user.isAdmin() && !invoice.getCustomer().getId().equals(user.getId())) {
            throw ApiException.forbidden("You are not authorized to access this invoice");
        }
        return invoice;
    }

    public Invoice getAuthorizedInvoiceById(Long invoiceId, CustomUserDetails user) {
        Invoice invoice = invoiceRepository.findById(invoiceId)
                .orElseThrow(() -> ApiException.notFound("Invoice not found"));
        if (!user.isAdmin() && !invoice.getCustomer().getId().equals(user.getId())) {
            throw ApiException.forbidden("You are not authorized to access this invoice");
        }
        return invoice;
    }

    public Map<String, Object> toDto(Invoice inv) {
        Booking b = inv.getBooking();
        Payment pay = paymentRepository.findFirstByBookingIdAndStatusOrderByCreatedAtDesc(b.getId(), "CAPTURED")
                .orElse(null);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", inv.getId());
        m.put("invoiceNumber", inv.getInvoiceNumber());
        m.put("issuedAt", inv.getIssuedAt() != null ? inv.getIssuedAt().toString() : "");
        m.put("bookingId", b.getId());
        m.put("bookingCode", b.getBookingCode());
        m.put("serviceName", b.getService().getName());
        m.put("appointmentDate", b.getAppointmentDate().toString());
        m.put("timeSlot", b.getTimeSlot());
        m.put("customerName", inv.getCustomer().getFullName());
        m.put("customerEmail", inv.getCustomer().getEmail());
        m.put("customerPhone", b.getContactPhone());
        m.put("billingAddress", b.getServiceAddressSnapshot());
        m.put("providerName", b.getProvider() != null ? b.getProvider().getFullName() : "To be assigned");
        m.put("subtotal", inv.getSubtotal());
        m.put("taxAmount", inv.getTaxAmount());
        m.put("discountAmount", inv.getDiscountAmount());
        m.put("totalAmount", inv.getTotalAmount());
        m.put("paymentMethod", pay != null && pay.getPaymentMethod() != null ? pay.getPaymentMethod() : "Razorpay Online");
        m.put("paymentReference", inv.getPaymentReference() != null ? inv.getPaymentReference() : "N/A");
        m.put("paymentStatus", inv.getPaymentStatus());
        return m;
    }

    public byte[] generatePdf(Invoice invoice) {
        Booking b = invoice.getBooking();
        Payment pay = paymentRepository.findFirstByBookingIdAndStatusOrderByCreatedAtDesc(b.getId(), "CAPTURED").orElse(null);
        String dateStr = DateTimeFormatter.ofPattern("dd MMM yyyy")
                .withZone(ZoneId.systemDefault())
                .format(invoice.getIssuedAt());

        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 36, 36, 36, 36);
            PdfWriter.getInstance(doc, out);
            doc.open();

            // Header Banner
            PdfPTable header = new PdfPTable(1);
            header.setWidthPercentage(100);
            PdfPCell brandCell = new PdfPCell();
            brandCell.setBackgroundColor(NAVY);
            brandCell.setPadding(18);
            brandCell.setBorder(Rectangle.NO_BORDER);
            Paragraph brandTitle = new Paragraph("LocalService", new Font(Font.HELVETICA, 22, Font.BOLD, Color.WHITE));
            brandTitle.setAlignment(Element.ALIGN_CENTER);
            Paragraph brandSub = new Paragraph("Trusted Local Service Marketplace", new Font(Font.HELVETICA, 10, Font.NORMAL, new Color(203, 213, 225)));
            brandSub.setAlignment(Element.ALIGN_CENTER);
            brandCell.addElement(brandTitle);
            brandCell.addElement(brandSub);
            header.addCell(brandCell);
            doc.add(header);

            Paragraph title = new Paragraph("TAX INVOICE", new Font(Font.HELVETICA, 16, Font.BOLD, NAVY));
            title.setAlignment(Element.ALIGN_CENTER);
            title.setSpacingBefore(16);
            title.setSpacingAfter(14);
            doc.add(title);

            // Metadata block
            Font labelFont = new Font(Font.HELVETICA, 9, Font.BOLD, MUTED);
            Font valueFont = new Font(Font.HELVETICA, 10, Font.NORMAL, NAVY);
            Font boldValue = new Font(Font.HELVETICA, 10, Font.BOLD, NAVY);

            PdfPTable meta = new PdfPTable(2);
            meta.setWidthPercentage(100);
            meta.setSpacingAfter(16);

            PdfPCell leftMeta = new PdfPCell();
            leftMeta.setBorder(Rectangle.NO_BORDER);
            leftMeta.addElement(new Paragraph("Invoice No: " + invoice.getInvoiceNumber(), boldValue));
            leftMeta.addElement(new Paragraph("Booking ID: " + b.getBookingCode(), valueFont));
            leftMeta.addElement(new Paragraph("Invoice Date: " + dateStr, valueFont));
            leftMeta.addElement(new Paragraph("Payment Status: " + invoice.getPaymentStatus(), boldValue));

            PdfPCell rightMeta = new PdfPCell();
            rightMeta.setBorder(Rectangle.NO_BORDER);
            rightMeta.setHorizontalAlignment(Element.ALIGN_RIGHT);
            rightMeta.addElement(new Paragraph("Payment Method: " + (pay != null && pay.getPaymentMethod() != null ? pay.getPaymentMethod() : "Razorpay Online"), valueFont));
            rightMeta.addElement(new Paragraph("Payment Ref: " + (invoice.getPaymentReference() != null ? invoice.getPaymentReference() : "N/A"), valueFont));
            rightMeta.addElement(new Paragraph("Appointment: " + b.getAppointmentDate() + " (" + b.getTimeSlot() + ")", valueFont));

            meta.addCell(leftMeta);
            meta.addCell(rightMeta);
            doc.add(meta);

            // Bill To / Service Provider
            PdfPTable parties = new PdfPTable(2);
            parties.setWidthPercentage(100);
            parties.setSpacingAfter(18);

            PdfPCell billTo = new PdfPCell();
            billTo.setBackgroundColor(LIGHT_BG);
            billTo.setBorderColor(BORDER);
            billTo.setPadding(10);
            billTo.addElement(new Paragraph("BILL TO", labelFont));
            billTo.addElement(new Paragraph(invoice.getCustomer().getFullName(), boldValue));
            billTo.addElement(new Paragraph(invoice.getCustomer().getEmail(), valueFont));
            billTo.addElement(new Paragraph(b.getContactPhone(), valueFont));
            billTo.addElement(new Paragraph(b.getServiceAddressSnapshot(), valueFont));

            PdfPCell providerCell = new PdfPCell();
            providerCell.setBackgroundColor(LIGHT_BG);
            providerCell.setBorderColor(BORDER);
            providerCell.setPadding(10);
            providerCell.addElement(new Paragraph("SERVICE PROVIDER", labelFont));
            providerCell.addElement(new Paragraph(b.getProvider() != null ? b.getProvider().getFullName() : "Assigned by LocalService", boldValue));
            if (b.getProvider() != null) {
                providerCell.addElement(new Paragraph(b.getProvider().getPhone(), valueFont));
                providerCell.addElement(new Paragraph(b.getProvider().getCity(), valueFont));
            }
            parties.addCell(billTo);
            parties.addCell(providerCell);
            doc.add(parties);

            // Line items table
            PdfPTable table = new PdfPTable(new float[]{4f, 1f, 1.5f});
            table.setWidthPercentage(100);
            table.setSpacingAfter(14);

            addTableHeader(table, "Service Description");
            addTableHeader(table, "Qty");
            addTableHeader(table, "Amount (INR)");

            addRowCell(table, b.getService().getName() + "\n" + b.getService().getCategory().getName(), Element.ALIGN_LEFT);
            addRowCell(table, "1", Element.ALIGN_CENTER);
            addRowCell(table, "Rs. " + invoice.getSubtotal(), Element.ALIGN_RIGHT);

            doc.add(table);

            // Totals
            PdfPTable totals = new PdfPTable(new float[]{4f, 2f});
            totals.setWidthPercentage(55);
            totals.setHorizontalAlignment(Element.ALIGN_RIGHT);
            addTotalRow(totals, "Subtotal", "Rs. " + invoice.getSubtotal(), false);
            addTotalRow(totals, "Tax (GST)", "Rs. " + invoice.getTaxAmount(), false);
            if (invoice.getDiscountAmount().signum() > 0) {
                addTotalRow(totals, "Discount", "- Rs. " + invoice.getDiscountAmount(), false);
            }
            addTotalRow(totals, "Total Paid", "Rs. " + invoice.getTotalAmount(), true);
            doc.add(totals);

            Paragraph footer = new Paragraph(
                    "\n\nThank you for choosing LocalService! This is a computer-generated tax invoice and does not require a physical signature.",
                    new Font(Font.HELVETICA, 9, Font.ITALIC, MUTED));
            footer.setAlignment(Element.ALIGN_CENTER);
            footer.setSpacingBefore(24);
            doc.add(footer);

            doc.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to generate invoice PDF", e);
        }
    }

    private void addTableHeader(PdfPTable table, String text) {
        PdfPCell cell = new PdfPCell(new Phrase(text, new Font(Font.HELVETICA, 10, Font.BOLD, Color.WHITE)));
        cell.setBackgroundColor(ROYAL);
        cell.setPadding(8);
        cell.setBorderColor(BORDER);
        table.addCell(cell);
    }

    private void addRowCell(PdfPTable table, String text, int align) {
        PdfPCell cell = new PdfPCell(new Phrase(text, new Font(Font.HELVETICA, 10, Font.NORMAL, NAVY)));
        cell.setPadding(10);
        cell.setHorizontalAlignment(align);
        cell.setBorderColor(BORDER);
        table.addCell(cell);
    }

    private void addTotalRow(PdfPTable table, String label, String value, boolean highlight) {
        Font f = new Font(Font.HELVETICA, highlight ? 11 : 10, highlight ? Font.BOLD : Font.NORMAL, NAVY);
        PdfPCell c1 = new PdfPCell(new Phrase(label, f));
        PdfPCell c2 = new PdfPCell(new Phrase(value, f));
        c1.setPadding(6);
        c2.setPadding(6);
        c2.setHorizontalAlignment(Element.ALIGN_RIGHT);
        c1.setBorderColor(BORDER);
        c2.setBorderColor(BORDER);
        if (highlight) {
            c1.setBackgroundColor(LIGHT_BG);
            c2.setBackgroundColor(LIGHT_BG);
        }
        table.addCell(c1);
        table.addCell(c2);
    }
}
