/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          SubjectService.java
 * @fecha         2026-11-09 11:08:16
 * @nota          Implementa la lógica de aplicación de las asignaturas.
 */

package com.sgp.systemsgp.service;

import java.util.List;
import java.time.LocalDateTime;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sgp.systemsgp.dto.subject.CreateSubjectRequest;
import com.sgp.systemsgp.dto.subject.SubjectResponse;
import com.sgp.systemsgp.dto.subject.UpdateSubjectRequest;
import com.sgp.systemsgp.exception.BadRequestException;
import com.sgp.systemsgp.exception.NotFoundException;
import com.sgp.systemsgp.model.AcademicCycle;
import com.sgp.systemsgp.model.Course;
import com.sgp.systemsgp.model.Grade;
import com.sgp.systemsgp.model.GradeParallel;
import com.sgp.systemsgp.model.Subject;
import com.sgp.systemsgp.repository.AcademicCycleRepository;
import com.sgp.systemsgp.repository.CourseRepository;
import com.sgp.systemsgp.repository.GradeParallelRepository;
import com.sgp.systemsgp.repository.GradeRepository;
import com.sgp.systemsgp.repository.SubjectRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class SubjectService {

    private final SubjectRepository subjectRepository;

    private final AcademicCycleRepository academicCycleRepository;

    private final CourseRepository courseRepository;

    private final GradeRepository gradeRepository;

    private final GradeParallelRepository gradeParallelRepository;

    /*
     * CREAR
     */
    public SubjectResponse create(
            CreateSubjectRequest request) {

        if (
                request.getCode() != null

                        &&

                        subjectRepository.existsByCode(
                                request.getCode())
        ) {

            throw new BadRequestException(
                    "El código de la asignatura ya existe");
        }

        Subject subject = Subject.builder()

                .name(request.getName())

                .code(request.getCode())

                .description(request.getDescription())

                .credits(request.getCredits())

                .hours(request.getHours())

                .active(
                        request.getActive() != null
                                ? request.getActive()
                                : true)

                .build();

        applyReference(subject, request.getAcademicCycleId(), request.getCourseId(),
                request.getGradeId(), request.getGradeParallelId(), true);

        subjectRepository.save(subject);

        return mapToResponse(subject);
    }

    /*
     * LISTAR
     */
    public List<SubjectResponse> getAll() {

        return subjectRepository.findByDeletedFalse()

                .stream()

                .map(this::mapToResponse)

                .toList();
    }

    /*
     * OBTENER
     */
    public SubjectResponse getById(Long id) {

        return mapToResponse(getEntity(id));
    }

    /*
     * UPDATE
     */
    public SubjectResponse update(

            Long id,

            UpdateSubjectRequest request) {

        Subject subject = getEntity(id);

        if (request.getName() != null) {
            subject.setName(request.getName());
        }

        if (request.getCode() != null) {
            subject.setCode(request.getCode());
        }

        if (request.getDescription() != null) {
            subject.setDescription(request.getDescription());
        }

        if (request.getCredits() != null) {
            subject.setCredits(request.getCredits());
        }

        if (request.getHours() != null) {
            subject.setHours(request.getHours());
        }

        if (request.getActive() != null) {
            subject.setActive(request.getActive());
        }

        applyReference(subject, request.getAcademicCycleId(), request.getCourseId(),
                request.getGradeId(), request.getGradeParallelId(), false);

        subjectRepository.save(subject);

        return mapToResponse(subject);
    }

    /*
     * ELIMINAR
     */
    public void delete(Long id) {

        Subject subject = getEntity(id);

        subject.setDeleted(true);

        subject.setDeletedAt(LocalDateTime.now());

        subject.setActive(false);

        subjectRepository.save(subject);
    }

    /*
     * ENTITY
     */
    private Subject getEntity(Long id) {

        return subjectRepository

                .findByIdAndDeletedFalse(id)

                .orElseThrow(() -> new NotFoundException(
                        "Asignatura no encontrada"));
    }

    /*
     * MAPPER
     */
    private SubjectResponse mapToResponse(
            Subject subject) {

        Grade grade = resolveGrade(subject);
        GradeParallel gradeParallel = subject.getGradeParallel();
        Course course = subject.getCourse();
        AcademicCycle academicCycle = course != null
                ? resolveCourseAcademicCycle(course)
                : subject.getAcademicCycle();

        return SubjectResponse.builder()

                .id(subject.getId())

                .name(subject.getName())

                .code(subject.getCode())

                .description(subject.getDescription())

                .credits(subject.getCredits())

                .hours(subject.getHours())

                /*
                 * UNIVERSIDAD
                 */
                .academicCycleId(
                        academicCycle != null
                                ? academicCycle.getId()
                                : null)

                .academicCycle(
                        academicCycle != null
                                ? academicCycle.getName()
                                : null)

                .courseId(
                        course != null
                                ? course.getId()
                                : null)

                .course(
                        course != null
                                ? course.getName()
                                : null)

                .careerId(
                        academicCycle != null

                                &&

                                academicCycle.getCareer() != null

                                        ? academicCycle
                                                .getCareer()
                                                .getId()

                                        : null)

                .career(
                        academicCycle != null

                                &&

                                academicCycle.getCareer() != null

                                        ? academicCycle
                                                .getCareer()
                                                .getName()

                                        : null)

                .facultyId(
                        academicCycle != null

                                &&

                                academicCycle.getCareer() != null

                                &&

                                academicCycle
                                        .getCareer()
                                        .getFaculty() != null

                                                ? academicCycle
                                                        .getCareer()
                                                        .getFaculty()
                                                        .getId()

                                                : null)

                .faculty(
                        academicCycle != null

                                &&

                                academicCycle.getCareer() != null

                                &&

                                academicCycle
                                        .getCareer()
                                        .getFaculty() != null

                                                ? academicCycle
                                                        .getCareer()
                                                        .getFaculty()
                                                        .getName()

                                                : null)

                /*
                 * ESCUELA / COLEGIO
                 */
                .gradeId(
                        grade != null
                                ? grade.getId()
                                : null)

                .grade(
                        grade != null
                                ? grade.getName()
                                : null)

                .gradeParallelId(
                        gradeParallel != null
                                ? gradeParallel.getId()
                                : null)

                .gradeParallel(
                        gradeParallel != null
                                ? gradeParallel.getName()
                                : null)

                .institutionId(
                        grade != null

                                &&

                                grade
                                        .getInstitution() != null

                                                ? grade
                                                        .getInstitution()
                                                        .getId()

                                                : null)

                .institution(
                        grade != null

                                &&

                                grade
                                        .getInstitution() != null

                                                ? grade
                                                        .getInstitution()
                                                        .getName()

                                                : null)

                .active(subject.isActive())

                .createdAt(subject.getCreatedAt())

                .updatedAt(subject.getUpdatedAt())

                .build();
    }

    private Grade resolveGrade(Subject subject) {

        if (subject.getGradeParallel() != null) {
            return subject.getGradeParallel().getGrade();
        }

        return subject.getGrade();
    }

    private void applyReference(Subject subject, Long cycleId, Long courseId,
            Long gradeId, Long parallelId, boolean required) {
        boolean university = cycleId != null || courseId != null;
        boolean school = gradeId != null || parallelId != null;
        if (university && school) {
            throw new BadRequestException("No se puede mezclar referencias universitarias y escolares en la misma asignatura");
        }
        if (!university && !school) {
            if (required) throw new BadRequestException("Debe seleccionar un ciclo académico o un grado");
            return;
        }

        AcademicCycle cycle = null;
        Course course = null;
        Grade grade = null;
        GradeParallel parallel = null;
        if (courseId != null) {
            course = courseRepository.findByIdAndDeletedFalse(courseId)
                    .orElseThrow(() -> new NotFoundException("Paralelo no encontrado"));
            cycle = resolveCourseAcademicCycle(course);
            if (cycleId != null && (cycle == null || !java.util.Objects.equals(cycleId, cycle.getId()))) {
                throw new BadRequestException("El paralelo no pertenece al ciclo académico seleccionado");
            }
        } else if (cycleId != null) {
            cycle = academicCycleRepository.findByIdAndDeletedFalse(cycleId)
                    .orElseThrow(() -> new NotFoundException("Ciclo académico no encontrado"));
        }
        if (parallelId != null) {
            parallel = gradeParallelRepository.findByIdAndDeletedFalse(parallelId)
                    .orElseThrow(() -> new NotFoundException("Paralelo no encontrado"));
            grade = parallel.getGrade();
            if (grade == null || (gradeId != null && !java.util.Objects.equals(gradeId, grade.getId()))) {
                throw new BadRequestException("El paralelo no pertenece al grado seleccionado");
            }
        } else if (gradeId != null) {
            grade = gradeRepository.findByIdAndDeletedFalse(gradeId)
                    .orElseThrow(() -> new NotFoundException("Grado no encontrado"));
        }
        // Assign the entire scope together; switching domains must clear every old reference.
        subject.setAcademicCycle(cycle);
        subject.setCourse(course);
        subject.setGrade(grade);
        subject.setGradeParallel(parallel);
    }

    private AcademicCycle resolveCourseAcademicCycle(Course course) {

        if (course == null) {
            return null;
        }

        if (course.getAcademicCycle() != null) {
            return course.getAcademicCycle();
        }

        return course.getSubject() != null
                ? course.getSubject().getAcademicCycle()
                : null;
    }
}
