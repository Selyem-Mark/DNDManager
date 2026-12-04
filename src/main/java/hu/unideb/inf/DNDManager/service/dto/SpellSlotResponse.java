package hu.unideb.inf.DNDManager.service.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record SpellSlotResponse(
        @NotNull @Min(1) @Max(9) Integer level,
        @NotNull @Min(0) Integer max,
        @Min(0) Integer used
) {
}
