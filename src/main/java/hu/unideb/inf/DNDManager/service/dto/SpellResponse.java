package hu.unideb.inf.DNDManager.service.dto;

import hu.unideb.inf.DNDManager.data.entity.UserEntity;

public record SpellResponse(
        Long id,
        String name,
        Integer spellLevel,
        String school,
        String castingTime,
        String range,
        String duration,
        String classes,
        String effect,
        String attacSave,
        Boolean isTemplate,
        Long user,
        String description
) {
}