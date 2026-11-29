package hu.unideb.inf.DNDManager.service.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UserResponse(
        long id,
        String username,
        String email,
        String type,
        String nem
) {
}
