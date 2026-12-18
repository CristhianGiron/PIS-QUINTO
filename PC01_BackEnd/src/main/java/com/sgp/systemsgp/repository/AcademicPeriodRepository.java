package com.sgp.systemsgp.repository;

import com.sgp.systemsgp.model.AcademicPeriod;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface AcademicPeriodRepository extends JpaRepository<AcademicPeriod, Long> {
    List<AcademicPeriod> findByInstitution_IdOrderByStartDateDescIdDesc(Long institutionId);
    Optional<AcademicPeriod> findFirstByInstitution_IdAndActiveTrue(Long institutionId);
    Optional<AcademicPeriod> findByIdAndInstitution_Id(Long id, Long institutionId);
    boolean existsByInstitution_IdAndCodeIgnoreCase(Long institutionId, String code);
}
