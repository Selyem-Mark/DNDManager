package hu.unideb.inf.DNDManager.service.dto;

public record CampMonsterResponse(
        Long id,
        Long camp,
        Long monster,
        Integer currentHp
) {
}
