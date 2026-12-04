package hu.unideb.inf.DNDManager.service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record FeatBonusResponse(
        @NotBlank @Size(max = 80) String target,
        @NotNull Integer value,
        @Size(max = 255) String note
) {
}