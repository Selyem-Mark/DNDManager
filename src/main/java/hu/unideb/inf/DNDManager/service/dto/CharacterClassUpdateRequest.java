package hu.unideb.inf.DNDManager.service.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CharacterClassUpdateRequest(
        @NotNull Long character,
        @NotBlank @Size(max = 100) String classname,
        @Min(1) Integer level
) {
}
