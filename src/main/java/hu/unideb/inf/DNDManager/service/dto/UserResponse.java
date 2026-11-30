package hu.unideb.inf.DNDManager.service.dto;


public record UserResponse(
        long id,
        String username,
        String email,
        String type,
        String nem
) {
}
