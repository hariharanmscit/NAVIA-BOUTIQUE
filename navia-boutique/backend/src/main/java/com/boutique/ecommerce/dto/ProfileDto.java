package com.boutique.ecommerce.dto;

import lombok.*;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ProfileDto {
    private UUID id;
    private String email;
    private String fullName;
    private String phone;
    private String address;
    private String role;
}
