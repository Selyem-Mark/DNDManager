package hu.unideb.inf.DNDManager.service.dto;

public record MonsterResponse(
        Long id,
        Boolean isTemplate,
        String name,
        String type,
        Integer maxHp,
        Integer ac,
        String desc,
        String dmNote,
        Integer dl,
        Long user
) {
}
