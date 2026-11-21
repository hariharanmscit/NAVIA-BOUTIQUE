package com.boutique.ecommerce.service;

import com.boutique.ecommerce.dto.ProfileDto;
import com.boutique.ecommerce.dto.UpdateProfileRequest;
import com.boutique.ecommerce.entity.Profile;
import com.boutique.ecommerce.exception.ResourceNotFoundException;
import com.boutique.ecommerce.repository.ProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ProfileService {

    private final ProfileRepository profileRepository;

    @Transactional(readOnly = true)
    public ProfileDto getProfile(UUID userId) {
        Profile profile = profileRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Profile not found"));
        return toDto(profile);
    }

    @Transactional
    public ProfileDto updateProfile(UUID userId, UpdateProfileRequest req) {
        Profile profile = profileRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Profile not found"));

        if (req.getFullName() != null && !req.getFullName().isBlank()) profile.setFullName(req.getFullName().trim());
        if (req.getPhone() != null) profile.setPhone(req.getPhone());
        if (req.getAddress() != null) profile.setAddress(req.getAddress());

        return toDto(profileRepository.save(profile));
    }

    private ProfileDto toDto(Profile p) {
        return ProfileDto.builder()
                .id(p.getId())
                .email(p.getEmail())
                .fullName(p.getFullName())
                .phone(p.getPhone())
                .address(p.getAddress())
                .role(p.getRole())
                .build();
    }
}
