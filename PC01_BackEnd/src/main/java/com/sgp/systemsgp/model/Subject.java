/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          Subject.java
 * @fecha         2026-11-09 11:08:16
 * @nota          Representa los datos persistentes de las asignaturas.
 */

package com.sgp.systemsgp.model;

import java.time.LocalDateTime;
import java.math.BigDecimal;

import com.sgp.systemsgp.model.listener.AuditEntityListener;

import jakarta.persistence.*;

import lombok.*;

@org.hibernate.annotations.Check(name = "ck_subject_exclusive_scope", constraints = "NOT ((academic_cycle_id IS NOT NULL OR course_id IS NOT NULL) AND (grade_id IS NOT NULL OR grade_parallel_id IS NOT NULL))")
@Entity
@Table(name = "subjects")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EntityListeners(AuditEntityListener.class)
public class Subject {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /*
     * DATOS
     */
    @Column(nullable = false)
    private String name;

    @Column(unique = true, nullable = false)
    private String code;

    @Column(length = 800)
    private String description;

    /*
     * UNIVERSIDAD
     */
    @Column(precision = 5, scale = 2)
    private BigDecimal credits;

    /*
     * GENERAL
     */
    private Integer hours;

    /*
     * RELACIONES UNIVERSIDAD
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "academic_cycle_id")
    private AcademicCycle academicCycle;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "course_id")
    private Course course;

    /*
     * RELACIONES ESCUELA/COLEGIO
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "grade_id")
    private Grade grade;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "grade_parallel_id")
    private GradeParallel gradeParallel;

    /*
     * CONTROL
     */
    @Builder.Default
    private boolean active = true;

    @Builder.Default
    private boolean deleted = false;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    private LocalDateTime deletedAt;
}
