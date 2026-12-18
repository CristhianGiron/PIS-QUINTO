package com.sgp.systemsgp.dto.academicperiod;

import lombok.Builder;
import lombok.Value;
import java.time.LocalDate;

@Value @Builder
public class AcademicPeriodResponse {
    Long id;
    Long institutionId;
    String institutionName;
    String code;
    String name;
    LocalDate startDate;
    LocalDate endDate;
    boolean active;
}
