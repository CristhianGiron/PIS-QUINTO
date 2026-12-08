/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          NormalizationFixtures.java
 * @fecha         2026-12-07 00:45:13
 * @nota          Comprueba el comportamiento de el módulo Normalization Fixtures mediante pruebas de regresión.
 */

package com.sgp.systemsgp.service;

import com.sgp.systemsgp.model.Course;
import com.sgp.systemsgp.model.PracticeOffering;
import jakarta.persistence.EntityManager;
import java.time.LocalDateTime;

/** Persist valid practice identities for integration fixtures, as the staff workflow does. */
final class NormalizationFixtures {
    private NormalizationFixtures() { }
    static PracticeOffering offering(EntityManager em, Course course) {
        var existing=em.createQuery("select p from PracticeOffering p where p.course=:course order by p.id", PracticeOffering.class)
                .setParameter("course", course).setMaxResults(1).getResultList();
        if (!existing.isEmpty()) return existing.get(0);
        var offering=PracticeOffering.builder().course(course).name("Práctica de prueba")
                .capacity(course.getCapacity() == null ? 20 : course.getCapacity()).startDate(course.getStartDate()).endDate(course.getEndDate()).enrollmentOpen(true).createdAt(LocalDateTime.now()).build();
        em.persist(offering);
        return offering;
    }
}
