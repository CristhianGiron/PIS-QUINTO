/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          PracticePeriod.java
 * @fecha         2026-11-09 11:08:16
 * @nota          Resuelve las fechas de la práctica y la compatibilidad con registros anteriores.
 */

package com.sgp.systemsgp.service;

import com.sgp.systemsgp.model.Enrollment;
import java.time.LocalDateTime;
import java.time.LocalTime;

/** Practice-specific dates override the academic period; the period is the default for legacy offerings. */
final class PracticePeriod {
    private PracticePeriod() {}
    static LocalDateTime start(Enrollment enrollment) {
        if (enrollment==null) return null;
        if (enrollment.getPractice()!=null && enrollment.getPractice().getStartDate()!=null) return enrollment.getPractice().getStartDate();
        var period=enrollment.getCourse()==null?null:enrollment.getCourse().getAcademicPeriod();
        return period==null || period.getStartDate()==null ? null : period.getStartDate().atStartOfDay();
    }
    static LocalDateTime end(Enrollment enrollment) {
        if (enrollment==null) return null;
        if (enrollment.getPractice()!=null && enrollment.getPractice().getEndDate()!=null) return enrollment.getPractice().getEndDate();
        var period=enrollment.getCourse()==null?null:enrollment.getCourse().getAcademicPeriod();
        return period==null || period.getEndDate()==null ? null : period.getEndDate().atTime(LocalTime.MAX);
    }
}
