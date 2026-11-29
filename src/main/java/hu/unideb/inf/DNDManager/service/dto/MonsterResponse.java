package hu.unideb.inf.DNDManager.service.dto;

public record MonsterResponse(
        Long id,
        Boolean isTemplate,
        String name,
        String type,
        String desc,
        String dmNote,
        Long userId
) {
}
