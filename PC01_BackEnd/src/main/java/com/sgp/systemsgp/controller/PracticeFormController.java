/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          PracticeFormController.java
 * @fecha         2026-11-09 11:08:16
 * @nota          Expone las operaciones HTTP relacionadas con los instrumentos de entrevista y observación.
 */

package com.sgp.systemsgp.controller;

import com.sgp.systemsgp.dto.practiceform.CreatePracticeFormRequest;
import com.sgp.systemsgp.dto.practiceform.PracticeFormResponse;
import com.sgp.systemsgp.service.PracticeFormService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import java.util.List;

@RestController
@RequestMapping("/api/practice-forms")
@RequiredArgsConstructor
public class PracticeFormController {

    private final PracticeFormService practiceFormService;

    @PostMapping
    @PreAuthorize("hasRole('ESTUDIANTE')")
    public PracticeFormResponse create(
            Authentication authentication,
            @Valid @RequestBody CreatePracticeFormRequest request) {

        return practiceFormService.create(
                authentication.getName(),
                request);
    }

    @PostMapping("/observations")
    @PreAuthorize("hasRole('ESTUDIANTE')")
    public PracticeFormResponse createObservation(
            Authentication authentication,
            @Valid @RequestBody CreatePracticeFormRequest request) {

        return practiceFormService.createObservation(
                authentication.getName(),
                request);
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('ESTUDIANTE')")
    public List<PracticeFormResponse> myForms(
            Authentication authentication) {

        return practiceFormService.myForms(authentication.getName());
    }

    @GetMapping("/observations/me")
    @PreAuthorize("hasRole('ESTUDIANTE')")
    public List<PracticeFormResponse> myObservationForms(
            Authentication authentication) {

        return practiceFormService.myObservationForms(authentication.getName());
    }

    @GetMapping("/assigned")
    @PreAuthorize("hasAnyRole('TUTOR_INSTITUCIONAL','DIRECTORA_INSTITUCION')")
    public List<PracticeFormResponse> assignedForms(
            Authentication authentication) {

        return practiceFormService.assignedForms(authentication.getName());
    }

    @GetMapping("/managed")
    @PreAuthorize("hasAnyRole('TUTOR_PRACTICAS','DIRECTOR_PRACTICAS','ADMIN')")
    public List<PracticeFormResponse> managedForms(
            Authentication authentication) {

        return practiceFormService.managedForms(authentication.getName());
    }

    @GetMapping("/observations/managed")
    @PreAuthorize("hasAnyRole('TUTOR_PRACTICAS','DIRECTOR_PRACTICAS','ADMIN')")
    public List<PracticeFormResponse> managedObservationForms(
            Authentication authentication) {

        return practiceFormService.managedObservationForms(authentication.getName());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ESTUDIANTE','TUTOR_INSTITUCIONAL','DIRECTORA_INSTITUCION','TUTOR_PRACTICAS','DIRECTOR_PRACTICAS','ADMIN')")
    public PracticeFormResponse getById(
            Authentication authentication,
            @PathVariable Long id) {

        return practiceFormService.getById(
                id,
                authentication.getName());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ESTUDIANTE')")
    public void deleteForm(Authentication authentication, @PathVariable Long id) {
        practiceFormService.deleteForm(id, authentication.getName());
    }

    @GetMapping("/{id}/pdf")
    @PreAuthorize("hasAnyRole('ESTUDIANTE','TUTOR_INSTITUCIONAL','DIRECTORA_INSTITUCION','TUTOR_PRACTICAS','DIRECTOR_PRACTICAS','ADMIN')")
    public org.springframework.http.ResponseEntity<byte[]> exportPdf(
            Authentication authentication,
            @PathVariable Long id) {
        return PdfResponseFactory.attachment(
                practiceFormService.exportPdf(id, authentication.getName()),
                "Instrumento de práctica " + id + ".pdf");
    }

    @GetMapping("/{id}/pdf/blank")
    @PreAuthorize("hasAnyRole('ESTUDIANTE','TUTOR_INSTITUCIONAL','DIRECTORA_INSTITUCION','TUTOR_PRACTICAS','DIRECTOR_PRACTICAS','ADMIN')")
    public org.springframework.http.ResponseEntity<byte[]> exportBlankPdf(
            Authentication authentication,
            @PathVariable Long id) {
        return PdfResponseFactory.attachment(
                practiceFormService.exportBlankPdf(id, authentication.getName()),
                "Instrumento en blanco " + id + ".pdf");
    }

    @PostMapping(value = "/{id}/completed-pdf", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('ESTUDIANTE','TUTOR_INSTITUCIONAL','DIRECTORA_INSTITUCION')")
    public PracticeFormResponse uploadCompletedPdf(
            Authentication authentication,
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file) {
        return practiceFormService.uploadCompletedPdf(id, authentication.getName(), file);
    }

    @GetMapping("/{id}/completed-pdf")
    @PreAuthorize("hasAnyRole('ESTUDIANTE','TUTOR_INSTITUCIONAL','DIRECTORA_INSTITUCION','TUTOR_PRACTICAS','DIRECTOR_PRACTICAS','ADMIN')")
    public ResponseEntity<byte[]> completedPdf(Authentication authentication, @PathVariable Long id) {
        PracticeFormService.CompletedPdf file = practiceFormService.completedPdf(id, authentication.getName());
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_PDF).contentLength(file.size())
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.inline().filename(file.filename()).build().toString())
                .body(file.data());
    }

    @PostMapping("/{id}/duplicate")
    @PreAuthorize("hasRole('ESTUDIANTE')")
    public PracticeFormResponse duplicate(
            Authentication authentication,
            @PathVariable Long id) {

        return practiceFormService.duplicate(
                id,
                authentication.getName());
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ESTUDIANTE')")
    public PracticeFormResponse updateDraft(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody CreatePracticeFormRequest request) {

        return practiceFormService.updateDraft(
                id,
                authentication.getName(),
                request);
    }

    @PostMapping("/{id}/send")
    @PreAuthorize("hasRole('ESTUDIANTE')")
    public PracticeFormResponse sendDraft(
            Authentication authentication,
            @PathVariable Long id) {

        return practiceFormService.sendDraft(
                id,
                authentication.getName());
    }

}
