package com.sgp.systemsgp.dto.enrollment;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public record UpdatePracticeOfferingRequest(
        @NotBlank @Size(max = 160) String name,
        @NotNull @Min(1) Integer capacity,
        LocalDateTime startDate,
        LocalDateTime endDate,
        String color) {
}
