package com.localservice.provider;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "provider_availability",
       uniqueConstraints = @UniqueConstraint(columnNames = {"provider_id", "available_date", "time_slot"}))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ProviderAvailability {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "provider_id", nullable = false)
    private ServiceProvider provider;

    @Column(name = "available_date", nullable = false)
    private LocalDate availableDate;

    @Column(name = "time_slot", nullable = false, length = 40)
    private String timeSlot;

    @Column(name = "is_booked", nullable = false)
    @Builder.Default
    private boolean booked = false;
}
