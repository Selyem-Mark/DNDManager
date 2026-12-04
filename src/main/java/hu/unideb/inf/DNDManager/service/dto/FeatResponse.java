package hu.unideb.inf.DNDManager.service.dto;

import java.util.List;

public record FeatResponse(
        Long id,
        String name,
        Integer minLevel,
        String description,
        List<FeatBonusResponse> bonuses
) {
}