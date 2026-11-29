package com.localservice.booking;

import com.localservice.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "cancellation_requests")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CancellationRequest {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "booking_id", nullable = false, unique = true)
    private Booking booking;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "requested_by", nullable = false)
    private User requestedBy;

    @Column(nullable = false, length = 500)
    private String reason;

    @Column(name = "cancellation_fee", nullable = false, precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal cancellationFee = BigDecimal.ZERO;

    @Column(name = "refundable_amount", nullable = false, precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal refundableAmount = BigDecimal.ZERO;

    @Column(name = "policy_applied", length = 255)
    private String policyApplied;

    @Column(nullable = false, length = 30)
    private String status; // APPROVED, REFUND_PENDING, REFUNDED, NO_REFUND

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
}
