package hu.unideb.inf.DNDManager.service.dto;

import hu.unideb.inf.DNDManager.data.entity.UserEntity;

import java.util.List;

public record FeatResponse(
        Long id,
        String name,
        Integer minLevel,
        String description,
        List<FeatBonusResponse> bonuses,
        Boolean isTemplate,
        Long user
) {
}