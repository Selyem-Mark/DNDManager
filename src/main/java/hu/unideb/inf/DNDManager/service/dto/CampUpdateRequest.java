package hu.unideb.inf.DNDManager.service.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record CampUpdateRequest(
        @NotBlank @Size(max = 100) String name,
        @Size(max = 300) String setting,
        @Size(max = 2000) String desc,
        @Size(max = 100) String status,
        Long currentLocation,
        @Min(0) Integer sessionNumber,
        LocalDate campStart,
        @NotNull Long dm,
        @Size(max = 2000) String dmNote
) {
}
