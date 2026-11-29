package hu.unideb.inf.DNDManager.service.dto;

public record CharacterClassResponse(
        Long id,
        Long character,
        String classname,
        Integer level
) {
}
