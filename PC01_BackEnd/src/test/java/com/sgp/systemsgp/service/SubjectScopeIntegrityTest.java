/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          SubjectScopeIntegrityTest.java
 * @fecha         2026-12-06 22:13:04
 * @nota          Comprueba el comportamiento de las asignaturas mediante pruebas de regresión.
 */

package com.sgp.systemsgp.service;

import com.sgp.systemsgp.dto.subject.CreateSubjectRequest;
import com.sgp.systemsgp.dto.subject.UpdateSubjectRequest;
import com.sgp.systemsgp.exception.BadRequestException;
import com.sgp.systemsgp.model.*;
import com.sgp.systemsgp.repository.*;
import jakarta.validation.Validation;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import java.util.Optional;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SubjectScopeIntegrityTest {
    @Mock SubjectRepository subjects;
    @Mock AcademicCycleRepository cycles;
    @Mock CourseRepository courses;
    @Mock GradeRepository grades;
    @Mock GradeParallelRepository parallels;
    @InjectMocks SubjectService service;
    Subject subject;
    Grade grade;
    GradeParallel parallel;

    @BeforeEach void fixture() {
        grade = Grade.builder().id(10L).name("Grade").build();
        parallel = GradeParallel.builder().id(11L).grade(grade).build();
        subject = Subject.builder().id(7L).name("Original").code("ORIGINAL")
                .grade(grade).gradeParallel(parallel).build();
    }

    @Test void switchingToUniversityClearsBothSchoolReferences() {
        when(subjects.findByIdAndDeletedFalse(7L)).thenReturn(Optional.of(subject));
        AcademicCycle cycle = AcademicCycle.builder().id(20L).build();
        when(cycles.findByIdAndDeletedFalse(20L)).thenReturn(Optional.of(cycle));
        UpdateSubjectRequest request = new UpdateSubjectRequest();
        request.setAcademicCycleId(20L);
        var response = service.update(7L, request);
        assertThat(response.getAcademicCycleId()).isEqualTo(20L);
        assertThat(subject.getGrade()).isNull();
        assertThat(subject.getGradeParallel()).isNull();
        assertThat(subject.getCourse()).isNull();
    }

    @Test void aNameOnlyUpdateIsValidAndKeepsItsExistingScope() {
        when(subjects.findByIdAndDeletedFalse(7L)).thenReturn(Optional.of(subject));
        UpdateSubjectRequest request = new UpdateSubjectRequest();
        request.setName("Renamed");
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            assertThat(factory.getValidator().validate(request)).isEmpty();
        }
        service.update(7L, request);
        assertThat(subject.getName()).isEqualTo("Renamed");
        assertThat(subject.getGradeParallel()).isSameAs(parallel);
        assertThat(subject.getGrade()).isSameAs(grade);
    }

    @Test void passingBothConsistentSchoolIdsRetainsTheParallel() {
        when(subjects.findByIdAndDeletedFalse(7L)).thenReturn(Optional.of(subject));
        when(parallels.findByIdAndDeletedFalse(11L)).thenReturn(Optional.of(parallel));
        UpdateSubjectRequest request = new UpdateSubjectRequest();
        request.setGradeId(10L); request.setGradeParallelId(11L);
        var response = service.update(7L, request);
        assertThat(response.getGradeParallelId()).isEqualTo(11L);
        assertThat(subject.getGradeParallel()).isSameAs(parallel);
        assertThat(subject.getGrade()).isSameAs(grade);
    }

    @Test void rejectsSchoolParentsThatDisagreeInsteadOfSilentlyDiscardingOne() {
        when(subjects.findByIdAndDeletedFalse(7L)).thenReturn(Optional.of(subject));
        when(parallels.findByIdAndDeletedFalse(11L)).thenReturn(Optional.of(parallel));
        UpdateSubjectRequest request = new UpdateSubjectRequest();
        request.setGradeId(99L); request.setGradeParallelId(11L);
        assertThatThrownBy(() -> service.update(7L, request)).isInstanceOf(BadRequestException.class);
        verify(subjects, never()).save(any());
        assertThat(subject.getGrade()).isSameAs(grade);
    }

    @Test void rejectsMixedScopesAtTheServiceBoundary() {
        when(subjects.findByIdAndDeletedFalse(7L)).thenReturn(Optional.of(subject));
        UpdateSubjectRequest request = new UpdateSubjectRequest();
        request.setAcademicCycleId(20L); request.setGradeParallelId(11L);
        assertThatThrownBy(() -> service.update(7L, request)).isInstanceOf(BadRequestException.class);
        verify(subjects, never()).save(any());
    }

    @Test void creationDerivesTheCycleFromTheSelectedCourse() {
        AcademicCycle cycle = AcademicCycle.builder().id(20L).build();
        Course course = Course.builder().id(21L).academicCycle(cycle).build();
        when(courses.findByIdAndDeletedFalse(21L)).thenReturn(Optional.of(course));
        CreateSubjectRequest request = new CreateSubjectRequest();
        request.setName("Subject"); request.setCode("SUBJECT"); request.setCourseId(21L); request.setAcademicCycleId(20L);
        var response = service.create(request);
        assertThat(response.getAcademicCycleId()).isEqualTo(20L);
        assertThat(response.getCourseId()).isEqualTo(21L);
        assertThat(response.getGradeId()).isNull();
    }

    @Test void creationRejectsACourseFromAnotherCycle() {
        Course course = Course.builder().id(21L).academicCycle(AcademicCycle.builder().id(20L).build()).build();
        when(courses.findByIdAndDeletedFalse(21L)).thenReturn(Optional.of(course));
        CreateSubjectRequest request = new CreateSubjectRequest();
        request.setCode("OTHER"); request.setCourseId(21L); request.setAcademicCycleId(99L);
        assertThatThrownBy(() -> service.create(request)).isInstanceOf(BadRequestException.class);
        verify(subjects, never()).save(any());
    }

    @Test void creationStillRequiresAnAcademicOrSchoolReference() {
        CreateSubjectRequest request = new CreateSubjectRequest(); request.setCode("EMPTY");
        assertThatThrownBy(() -> service.create(request)).isInstanceOf(BadRequestException.class);
        assertThat(request.isAcademicReferenceValid()).isFalse();
        verify(subjects, never()).save(any());
    }
}
