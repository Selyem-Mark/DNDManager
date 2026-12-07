package hu.unideb.inf.DNDManager.service.dto;

import hu.unideb.inf.DNDManager.data.entity.UserEntity;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record FeatUpdateRequest(
        @NotBlank @Size(max = 120) String name,
        @Min(1) Integer minLevel,
        @Size(max = 2000) String description,
        @Valid List<FeatBonusResponse> bonuses,
        Boolean isTemplate,
        Long user
) {
}