package hu.unideb.inf.DNDManager.service.dto;

import hu.unideb.inf.DNDManager.data.entity.UserEntity;
import jakarta.persistence.Column;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record SpellCreateRequest(
        @NotBlank @Size(max = 120) String name,
        @NotNull @Min(0) @Max(9) Integer spellLevel,
        @Size(max = 60) String school,
        @Size(max = 80) String castingTime,
        @Size(max = 80) String range,
        @Size(max = 80) String duration,
        @Size(max = 255) String classes,
        @Size(max = 4000) String description,
        Boolean isTemplate,
        Long user,
        String effect,
        String attacSave
) {
}