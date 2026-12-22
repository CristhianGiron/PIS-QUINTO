package com.sgp.systemsgp.controller;

import com.sgp.systemsgp.dto.academicperiod.*;
import com.sgp.systemsgp.service.AcademicPeriodService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;
import java.util.List;

@RestController @RequestMapping("/api/academic-periods") @RequiredArgsConstructor
public class AcademicPeriodController {
    private final AcademicPeriodService service;
    @GetMapping("/institution/{institutionId}") @PreAuthorize("hasRole('ADMIN')")
    public List<AcademicPeriodResponse> byInstitution(@PathVariable Long institutionId) { return service.byInstitution(institutionId); }
    @GetMapping("/career/{careerId}") @PreAuthorize("hasAnyRole('ADMIN','DIRECTOR_PRACTICAS')")
    public List<AcademicPeriodResponse> byCareer(Authentication actor, @PathVariable Long careerId) { return service.byCareer(actor.getName(), careerId); }
    @PostMapping @PreAuthorize("hasRole('ADMIN')")
    public AcademicPeriodResponse create(@Valid @RequestBody CreateAcademicPeriodRequest request) { return service.create(request); }
    @PatchMapping("/{id}/activate") @PreAuthorize("hasRole('ADMIN')")
    public AcademicPeriodResponse activate(@PathVariable Long id) { return service.activate(id); }
}
