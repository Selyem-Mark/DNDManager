package hu.unideb.inf.DNDManager.service.dto;


import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UserLoginRequest(
        @NotBlank @Size(max = 60) String username,
        @NotBlank @Size(max = 100) String password
) {
}
