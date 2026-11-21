package com.boutique.ecommerce.security;

import com.boutique.ecommerce.entity.Profile;
import org.junit.jupiter.api.Test;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

class LocalJwtServiceTest {
    private static final String SECRET = "unit-test-secret-key-at-least-32-characters-long";

    @Test
    void generatedTokenCanBeParsed() {
        LocalJwtService service = new LocalJwtService(SECRET, 60);
        Profile profile = Profile.builder().id(UUID.randomUUID()).email("test@example.com")
                .fullName("Test User").passwordHash("not-used").role("customer").build();
        var claims = service.parse(service.generate(profile));
        assertEquals(profile.getId().toString(), claims.getSubject());
        assertEquals(profile.getEmail(), claims.get("email"));
    }

    @Test
    void rejectsWeakSecret() {
        assertThrows(IllegalArgumentException.class, () -> new LocalJwtService("short", 60));
    }
}
