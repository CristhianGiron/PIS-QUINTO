/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          DocumentPdfData.java
 * @fecha         2026-11-09 11:08:16
 * @nota          Implementa el componente DocumentPdfData del backend del SGP.
 */

package com.sgp.systemsgp.service;
import com.sgp.systemsgp.model.AcademicCycle;
import com.sgp.systemsgp.model.Account;
import com.sgp.systemsgp.model.Career;
import com.sgp.systemsgp.model.Course;
import com.sgp.systemsgp.model.Enrollment;
import com.sgp.systemsgp.model.Institution;
import com.sgp.systemsgp.service.pdf.PdfExportService;

import com.sgp.systemsgp.model.*;
import java.text.Normalizer;
import java.util.*;

/** Academic and institutional data shared by the six reference documents. */
final class DocumentPdfData {
    private static final List<String> ROMAN_CYCLE_NUMBERS = List.of("I", "II", "III", "IV", "V", "VI", "VII", "VIII");
    private static final Map<String, Integer> CYCLE_ORDINALS = Map.ofEntries(
            Map.entry("primer", 1), Map.entry("primero", 1),
            Map.entry("segundo", 2), Map.entry("tercer", 3), Map.entry("tercero", 3),
            Map.entry("cuarto", 4), Map.entry("quinto", 5), Map.entry("sexto", 6),
            Map.entry("septimo", 7), Map.entry("octavo", 8));

    private DocumentPdfData() { }

    static AcademicCycle academicCycle(Course course, Account student) {
        if (course != null && course.getAcademicCycle() != null) return course.getAcademicCycle();
        if (course != null && course.getSubject() != null && course.getSubject().getAcademicCycle() != null)
            return course.getSubject().getAcademicCycle();
        return student != null ? student.getAcademicCycle() : null;
    }

    static String cycle(Course course, Account student) {
        AcademicCycle cycle = academicCycle(course, student);
        if (cycle == null) return null;

        Integer orderNumber = cycle.getOrderNumber();
        if (orderNumber != null && orderNumber >= 1 && orderNumber <= ROMAN_CYCLE_NUMBERS.size()) {
            return ROMAN_CYCLE_NUMBERS.get(orderNumber - 1);
        }

        String name = cycle.getName();
        if (name == null || name.isBlank()) return null;
        String normalized = Normalizer.normalize(name, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .toLowerCase(Locale.ROOT);
        for (Map.Entry<String, Integer> ordinal : CYCLE_ORDINALS.entrySet()) {
            if (normalized.matches(".*\\b" + ordinal.getKey() + "\\b.*")) {
                return ROMAN_CYCLE_NUMBERS.get(ordinal.getValue() - 1);
            }
        }
        java.util.regex.Matcher roman = java.util.regex.Pattern
                .compile("\\b(VIII|VII|VI|V|IV|III|II|I)\\b", java.util.regex.Pattern.CASE_INSENSITIVE)
                .matcher(name);
        if (roman.find()) return roman.group(1).toUpperCase(Locale.ROOT);
        java.util.regex.Matcher numeric = java.util.regex.Pattern.compile("\\bciclo\\s+([1-8])\\b").matcher(normalized);
        return numeric.find() ? ROMAN_CYCLE_NUMBERS.get(Integer.parseInt(numeric.group(1)) - 1) : null;
    }

    static String period(Course course) {
        return course == null || course.getAcademicPeriod() == null ? null : course.getAcademicPeriod().getName();
    }

    static String subject(Course course) {
        return course != null && course.getSubject() != null ? course.getSubject().getName() : null;
    }

    static String tutorRole(Course course) {
        String subject = subject(course);
        return subject == null ? "DOCENTE TUTOR DE PRÁCTICAS" : "DOCENTE DE LA ASIGNATURA DE " + subject.toUpperCase(Locale.ROOT);
    }

    static String name(Account account) {
        if (account == null) return null;
        if (account.getPerson() == null) return account.getUsername();
        String fullName = (Objects.toString(account.getPerson().getNames(), "") + " "
                + Objects.toString(account.getPerson().getLastNames(), "")).trim();
        if (fullName.isBlank()) fullName = account.getUsername();
        List<String> titles = !account.getPerson().isAcademicTitlesVerified() || account.getPerson().getAcademicTitles() == null
                ? List.of()
                : account.getPerson().getAcademicTitles().stream()
                        .filter(Objects::nonNull).map(String::trim).filter(title -> !title.isBlank()).distinct().toList();
        return titles.isEmpty() ? fullName : fullName + "\nCredenciales académicas: " + String.join("; ", titles);
    }

    static String career(Course course, Account student) {
        AcademicCycle cycle = academicCycle(course, student);
        Career career = cycle != null ? cycle.getCareer() : null;
        if (career == null && student != null) career = student.getCareer();
        return career != null ? career.getName() : null;
    }

    static String degree(Course course, Account student) {
        AcademicCycle cycle = academicCycle(course, student);
        Career career = cycle == null ? null : cycle.getCareer();
        if (career == null && student != null) career = student.getCareer();
        return career == null ? null : career.getDegreeTitle();
    }

    static List<PdfExportService.PdfField> institution(PdfExportService pdf, Institution institution,
            String name, String code, String address, Account tutor, boolean counts) {
        List<PdfExportService.PdfField> fields = new ArrayList<>();
        fields.add(pdf.field("@subheading", "Datos de la Institución Educativa"));
        fields.add(pdf.field("Nombre de la Institución", name));
        fields.add(pdf.field("Código AMIE", code));
        fields.add(pdf.field("Dirección", address));
        if (institution != null) {
            fields.add(pdf.field("Parroquia", institution.getParish() == null ? null : institution.getParish().getName()));
            fields.add(pdf.field("Cantón", institution.getCanton() == null ? null : institution.getCanton().getName()));
            fields.add(pdf.field("Provincia", institution.getProvince() == null ? null : institution.getProvince().getName()));
            String levels = institution.getEducationLevels() == null ? null : institution.getEducationLevels().stream()
                    .sorted().map(level -> switch (level) {
                        case EI -> "Educación Inicial";
                        case EGB -> "Educación General Básica";
                        case BGU -> "Bachillerato General Unificado";
                    }).reduce((a, b) -> a + ", " + b).orElse(null);
            fields.add(pdf.field("Niveles educativos que ofrece", levels));
            fields.add(pdf.field("Sostenimiento", readable(institution.getSupport())));
            fields.add(pdf.field("Régimen escolar", readable(institution.getRegime())));
            fields.add(pdf.field("Modalidad", readable(institution.getModality())));
            if (counts) {
                fields.add(pdf.field("Número de Docentes", institution.getTeacherCount()));
                fields.add(pdf.field("Número de Estudiantes", institution.getStudentCount()));
            }
        }
        fields.add(pdf.field("Tutor Institucional", name(tutor)));
        return fields;
    }

    static Account institutionalTutor(Enrollment enrollment) {
        return InstitutionalAssignmentResolver.institutionalTutor(enrollment);
    }

    private static String readable(Enum<?> value) {
        if (value == null) return null;
        String text = value.name().toLowerCase(Locale.ROOT).replace('_', ' ');
        return Character.toUpperCase(text.charAt(0)) + text.substring(1);
    }
}
