package com.boutique.ecommerce.service;

import com.boutique.ecommerce.dto.*;
import com.boutique.ecommerce.entity.Profile;
import com.boutique.ecommerce.exception.BadRequestException;
import com.boutique.ecommerce.repository.ProfileRepository;
import com.boutique.ecommerce.security.LocalJwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {
    private final ProfileRepository profiles;
    private final PasswordEncoder passwordEncoder;
    private final LocalJwtService jwtService;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        if (profiles.existsByEmailIgnoreCase(email)) throw new BadRequestException("Email is already registered");
        Profile profile = Profile.builder()
                .id(UUID.randomUUID())
                .email(email)
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName().trim())
                .role("customer")
                .build();
        profiles.save(profile);
        return response(profile);
    }

    public AuthResponse login(AuthRequest request) {
        Profile profile = profiles.findByEmailIgnoreCase(request.getEmail().trim())
                .orElseThrow(() -> new BadRequestException("Invalid email or password"));
        if (!passwordEncoder.matches(request.getPassword(), profile.getPasswordHash()))
            throw new BadRequestException("Invalid email or password");
        return response(profile);
    }

    private AuthResponse response(Profile profile) {
        ProfileDto dto = ProfileDto.builder().id(profile.getId()).email(profile.getEmail()).fullName(profile.getFullName())
                .phone(profile.getPhone()).address(profile.getAddress()).role(profile.getRole()).build();
        return new AuthResponse(jwtService.generate(profile), dto);
    }
}
