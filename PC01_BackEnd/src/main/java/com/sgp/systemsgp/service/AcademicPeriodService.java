package com.sgp.systemsgp.service;

import com.sgp.systemsgp.dto.academicperiod.*;
import com.sgp.systemsgp.exception.BadRequestException;
import com.sgp.systemsgp.exception.NotFoundException;
import com.sgp.systemsgp.model.AcademicPeriod;
import com.sgp.systemsgp.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.List;

@Service @RequiredArgsConstructor @Transactional(readOnly = true)
public class AcademicPeriodService {
    private final AcademicPeriodRepository periods;
    private final InstitutionRepository institutions;
    private final CareerRepository careers;
    private final CourseStudentMembershipRepository memberships;
    private final AccountRepository accounts;

    public List<AcademicPeriodResponse> byCareer(String username, Long careerId) {
        var career = careers.findByIdAndDeletedFalse(careerId).orElseThrow(() -> new NotFoundException("Carrera no encontrada"));
        var institution = career.getFaculty() == null ? null : career.getFaculty().getInstitution();
        if (institution == null) throw new BadRequestException("La carrera debe estar vinculada a una universidad");
        var actor = accounts.findByUsernameAndDeletedFalse(username).orElseThrow(() -> new NotFoundException("Cuenta no encontrada"));
        boolean admin = actor.getRoles().stream().anyMatch(role -> "ROLE_ADMIN".equals(role.getName()));
        boolean director = actor.getRoles().stream().anyMatch(role -> "ROLE_DIRECTOR_PRACTICAS".equals(role.getName()));
        if (!admin && (!director || actor.getCareer() == null || !actor.getCareer().getId().equals(careerId)))
            throw new org.springframework.security.access.AccessDeniedException("Solo puedes consultar periodos de tu carrera asignada");
        return periods.findByInstitution_IdOrderByStartDateDescIdDesc(institution.getId()).stream().map(this::response).toList();
    }

    public List<AcademicPeriodResponse> byInstitution(Long institutionId) {
        var institution = institutions.findByIdAndDeletedFalse(institutionId)
                .orElseThrow(() -> new NotFoundException("Universidad no encontrada"));
        if (institution.getType() != com.sgp.systemsgp.enums.InstitutionType.UNIVERSIDAD)
            throw new BadRequestException("Los periodos lectivos pertenecen a una universidad");
        return periods.findByInstitution_IdOrderByStartDateDescIdDesc(institutionId).stream()
                .map(this::response).toList();
    }

    @Transactional
    public AcademicPeriodResponse create(CreateAcademicPeriodRequest request) {
        var institution = institutions.findByIdAndDeletedFalse(request.getInstitutionId()).orElseThrow(() -> new NotFoundException("Universidad no encontrada"));
        if (periods.existsByInstitution_IdAndCodeIgnoreCase(institution.getId(), request.getCode().trim()))
            throw new BadRequestException("Ya existe un periodo con ese código en la universidad");
        boolean firstPeriod = periods.findFirstByInstitution_IdAndActiveTrue(institution.getId()).isEmpty();
        var period = AcademicPeriod.builder().institution(institution).code(request.getCode().trim()).name(request.getName().trim())
                .startDate(request.getStartDate()).endDate(request.getEndDate()).active(firstPeriod).createdAt(LocalDateTime.now()).build();
        if (firstPeriod) memberships.deactivateForInstitution(institution.getId());
        return response(periods.save(period));
    }

    @Transactional
    public AcademicPeriodResponse activate(Long id) {
        var target = periods.findById(id).orElseThrow(() -> new NotFoundException("Periodo académico no encontrado"));
        periods.findByInstitution_IdOrderByStartDateDescIdDesc(target.getInstitution().getId()).stream()
                .filter(AcademicPeriod::isActive).forEach(period -> { period.setActive(false); period.setUpdatedAt(LocalDateTime.now()); });
        // Cierra la pertenencia vigente del periodo anterior, manteniendo intactas sus filas como historial.
        memberships.deactivateForInstitution(target.getInstitution().getId());
        target.setActive(true);
        target.setUpdatedAt(LocalDateTime.now());
        return response(periods.save(target));
    }

    private AcademicPeriodResponse response(AcademicPeriod p) {
        return AcademicPeriodResponse.builder().id(p.getId()).institutionId(p.getInstitution().getId())
                .institutionName(p.getInstitution().getName()).code(p.getCode()).name(p.getName())
                .startDate(p.getStartDate()).endDate(p.getEndDate()).active(p.isActive()).build();
    }
}
