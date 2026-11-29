package hu.unideb.inf.DNDManager.service.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UserCreateRequest(
        @NotBlank @Size(max = 100) String username,
        @NotBlank @Size(max = 100) String password,
        @Email @Size(max = 100) String email,
        @Size(max = 10) String nem
){}

