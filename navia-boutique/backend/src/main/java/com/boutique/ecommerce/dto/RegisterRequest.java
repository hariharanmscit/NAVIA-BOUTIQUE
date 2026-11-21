package com.boutique.ecommerce.dto;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;
@Getter @Setter
public class RegisterRequest {
    @NotBlank @Size(max=120) private String fullName;
    @NotBlank @Email private String email;
    @NotBlank @Size(min=8, max=72) private String password;
}
