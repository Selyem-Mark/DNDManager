package hu.unideb.inf.DNDManager.service.dto;

public record SpellResponse(
        Long id,
        String name,
        Integer spellLevel,
        String school,
        String castingTime,
        String range,
        String duration,
        String classes,
        String description
) {
}