package hu.unideb.inf.DNDManager.service.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record CampCharacterCreateRequest(
        @NotNull Long camp,
        @NotNull Long character,
        @Size(max = 100) String status,
        LocalDate joined
) {
}
