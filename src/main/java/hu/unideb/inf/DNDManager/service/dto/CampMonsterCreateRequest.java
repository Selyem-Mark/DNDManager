package hu.unideb.inf.DNDManager.service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CampMonsterCreateRequest(
        @NotNull Long camp,
        @NotNull Long monster,
        Integer currentHp
) {
}
