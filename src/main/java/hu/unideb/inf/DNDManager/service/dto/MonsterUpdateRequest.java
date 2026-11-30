package hu.unideb.inf.DNDManager.service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record MonsterUpdateRequest(
        Boolean isTemplate,
        @NotBlank @Size(max = 100) String name,
        String type,
        Integer maxHp,
        Integer ac,
        String desc,
        String dmNote,
        Integer dl,
        @NotNull Long user
) {
}
