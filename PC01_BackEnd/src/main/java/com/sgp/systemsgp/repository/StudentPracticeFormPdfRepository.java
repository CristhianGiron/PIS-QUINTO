package com.sgp.systemsgp.repository;

import com.sgp.systemsgp.model.StudentPracticeFormPdf;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface StudentPracticeFormPdfRepository extends JpaRepository<StudentPracticeFormPdf, Long> {
    Optional<StudentPracticeFormPdf> findByFormId(Long formId);
}
