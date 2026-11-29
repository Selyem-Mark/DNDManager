package hu.unideb.inf.DNDManager.service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CampMonsterUpdateRequest(
        @NotNull Long camp,
        @NotNull Long monster,
        Integer currentHp
) {
}
