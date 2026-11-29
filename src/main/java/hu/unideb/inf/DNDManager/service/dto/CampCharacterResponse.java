package hu.unideb.inf.DNDManager.service.dto;


import java.time.LocalDate;

public record CampCharacterResponse(
        Long id,
        Long camp,
        Long character,
        String status,
        LocalDate joined
) {
}
