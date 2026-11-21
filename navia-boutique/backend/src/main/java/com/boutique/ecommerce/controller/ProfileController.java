package com.boutique.ecommerce.controller;

import com.boutique.ecommerce.dto.ProfileDto;
import com.boutique.ecommerce.dto.UpdateProfileRequest;
import com.boutique.ecommerce.service.ProfileService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/profile")
@RequiredArgsConstructor
public class ProfileController {

    private final ProfileService profileService;

    @GetMapping("/me")
    public ProfileDto me() {
        return profileService.getProfile(CurrentUser.get().getUserId());
    }

    @PutMapping("/me")
    public ProfileDto updateMe(@RequestBody UpdateProfileRequest req) {
        return profileService.updateProfile(CurrentUser.get().getUserId(), req);
    }
}
