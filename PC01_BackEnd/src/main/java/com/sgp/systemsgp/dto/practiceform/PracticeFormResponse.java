/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          PracticeFormResponse.java
 * @fecha         2026-11-09 11:08:16
 * @nota          Define los datos de respuesta para los instrumentos de entrevista y observación.
 */

package com.sgp.systemsgp.dto.practiceform;

import com.sgp.systemsgp.enums.PracticeFormKind;
import com.sgp.systemsgp.enums.PracticeFormStatus;
import com.sgp.systemsgp.enums.PracticeFormTargetRole;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Builder
public class PracticeFormResponse {

    private Long id;

    private Long enrollmentId;

    private Long courseId;

    private String courseName;

    private String practiceName;

    private String coverImageUrl;

    private String student;

    private String studentFullName;

    private String institutionalTutorName;

    private Long educationalInstitutionId;

    private String educationalInstitutionName;

    private PracticeFormTargetRole targetRole;

    private PracticeFormKind formKind;

    private String target;

    private PracticeFormStatus status;

    private String title;

    private String description;

    private LocalDateTime createdAt;

    private String completedPdfFilename;

    private Long completedPdfSize;

    private LocalDateTime completedPdfUploadedAt;

    private String completedPdfUploadedBy;

    private String completedPdfUrl;

    private List<PracticeFormQuestionResponse> questions;
}
