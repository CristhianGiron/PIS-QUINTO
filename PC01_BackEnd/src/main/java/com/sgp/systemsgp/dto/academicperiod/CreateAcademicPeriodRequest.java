package com.sgp.systemsgp.dto.academicperiod;

import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.Setter;
import java.time.LocalDate;

@Getter @Setter
public class CreateAcademicPeriodRequest {
    @NotNull @Positive private Long institutionId;
    @NotBlank @Size(max = 40) private String code;
    @NotBlank @Size(max = 120) private String name;
    private LocalDate startDate;
    private LocalDate endDate;
    @AssertTrue(message = "La fecha de fin no puede ser anterior al inicio")
    public boolean isDateRangeValid() { return startDate == null || endDate == null || !endDate.isBefore(startDate); }
}
