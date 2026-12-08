/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          AcademicCycleIntegrityTest.java
 * @fecha         2026-12-07 00:45:13
 * @nota          Comprueba el comportamiento de los ciclos académicos mediante pruebas de regresión.
 */

package com.sgp.systemsgp.service;

import com.sgp.systemsgp.dto.academiccycle.UpdateAcademicCycleRequest;
import com.sgp.systemsgp.exception.BadRequestException;
import com.sgp.systemsgp.model.AcademicCycle;
import com.sgp.systemsgp.model.Career;
import com.sgp.systemsgp.repository.AcademicCycleRepository;
import com.sgp.systemsgp.repository.CareerRepository;
import org.junit.jupiter.api.Test;
import java.util.Optional;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class AcademicCycleIntegrityTest {
    @Test void updateRejectsAnotherCycleNameInTheSameCareer() {
        var cycles=mock(AcademicCycleRepository.class);
        var career=Career.builder().id(10L).build();
        var cycle=AcademicCycle.builder().id(1L).career(career).name("Original").build();
        when(cycles.findByIdAndDeletedFalse(1L)).thenReturn(Optional.of(cycle));
        when(cycles.existsByNameIgnoreCaseAndCareerIdAndIdNot("Repetido",10L,1L)).thenReturn(true);
        var request=new UpdateAcademicCycleRequest(); request.setName("Repetido");
        var service=new AcademicCycleService(cycles,mock(CareerRepository.class));
        assertThatThrownBy(()->service.update(1L,request)).isInstanceOf(BadRequestException.class);
        assertThat(cycle.getName()).isEqualTo("Original");
        verify(cycles,never()).save(any());
    }
    @Test void sameNameOnTheSameRecordIsAllowed() {
        var cycles=mock(AcademicCycleRepository.class);
        var cycle=AcademicCycle.builder().id(1L).career(Career.builder().id(10L).build()).name("Actual").build();
        when(cycles.findByIdAndDeletedFalse(1L)).thenReturn(Optional.of(cycle));
        var request=new UpdateAcademicCycleRequest();request.setName("Actual");
        assertThat(new AcademicCycleService(cycles,mock(CareerRepository.class)).update(1L,request).getName()).isEqualTo("Actual");
        verify(cycles).existsByNameIgnoreCaseAndCareerIdAndIdNot("Actual",10L,1L);
    }
}
