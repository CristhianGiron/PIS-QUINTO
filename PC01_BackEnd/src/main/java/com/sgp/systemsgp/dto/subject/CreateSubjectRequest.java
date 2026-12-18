/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          CreateSubjectRequest.java
 * @fecha         2026-11-09 11:08:16
 * @nota          Define los datos de entrada para las asignaturas.
 */

package com.sgp.systemsgp.dto.subject;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CreateSubjectRequest {

    @NotBlank(message = "El nombre de la asignatura es obligatorio")
    @Size(max = 120, message = "El nombre de la asignatura no puede superar 120 caracteres")
    private String name;

    @NotBlank(message = "El código de la asignatura es obligatorio")
    @Size(max = 30, message = "El código de la asignatura no puede superar 30 caracteres")
    @Pattern(regexp = "^[A-Za-z0-9._-]+$", message = "El código de la asignatura solo puede contener letras, números, punto, guion y guion bajo")
    private String code;

    @Size(max = 800, message = "La descripción de la asignatura no puede superar 800 caracteres")
    private String description;

    @PositiveOrZero(message = "Los créditos no pueden ser negativos")
    @Max(value = 30, message = "Los créditos no pueden superar 30")
    @Digits(integer = 3, fraction = 2, message = "Los créditos admiten hasta dos decimales")
    private BigDecimal credits;

    @PositiveOrZero(message = "Las horas no pueden ser negativas")
    @Max(value = 1000, message = "Las horas no pueden superar 1000")
    private Integer hours;

    /*
     * UNIVERSIDAD
     */
    @Positive(message = "El ciclo académico seleccionado no es válido")
    private Long academicCycleId;

    @Positive(message = "El paralelo seleccionado no es válido")
    private Long courseId;

    /*
     * ESCUELA / COLEGIO
     */
    @Positive(message = "El grado seleccionado no es válido")
    private Long gradeId;

    @Positive(message = "El paralelo seleccionado no es válido")
    private Long gradeParallelId;

    private Boolean active;

    @AssertTrue(message = "Debe seleccionar un paralelo universitario o un paralelo institucional, pero no ambos")
    public boolean isAcademicReferenceValid() {
        boolean hasUniversityReference = academicCycleId != null || courseId != null;
        boolean hasSchoolReference = gradeId != null || gradeParallelId != null;
        return hasUniversityReference ^ hasSchoolReference;
    }
}
