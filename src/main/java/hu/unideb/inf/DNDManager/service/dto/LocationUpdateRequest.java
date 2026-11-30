package hu.unideb.inf.DNDManager.service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record LocationUpdateRequest(
        Boolean isTemplate,
        @NotBlank @Size(max = 255) String name,
        String type,
        String desc,
        String dmNote,
        @NotNull Long user
        ) {
}
