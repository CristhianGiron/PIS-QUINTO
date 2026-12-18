package com.sgp.systemsgp.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** Periodo lectivo de una institución, distinto del ciclo curricular de una carrera. */
@Entity
@Table(name = "academic_periods", uniqueConstraints = @UniqueConstraint(name = "uk_academic_period_institution_code", columnNames = {"institution_id", "code"}))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AcademicPeriod {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "institution_id", nullable = false) private Institution institution;
    @Column(nullable = false, length = 40) private String code;
    @Column(nullable = false, length = 120) private String name;
    private LocalDate startDate;
    private LocalDate endDate;
    @Builder.Default @Column(nullable = false) private boolean active = false;
    @Column(nullable = false) private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
