package hu.unideb.inf.DNDManager.service.dto;

import java.time.LocalDate;

public record CampResponse(
        Long id,
        String name,
        String setting,
        String desc,
        String status,
        Long currentLocation,
        Integer sessionNumber,
        LocalDate campStart,
        Long dm,
        String dmNote
) {
}
