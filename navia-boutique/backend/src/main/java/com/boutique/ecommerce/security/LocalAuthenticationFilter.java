package com.boutique.ecommerce.security;

import com.boutique.ecommerce.entity.Profile;
import com.boutique.ecommerce.repository.ProfileRepository;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.util.List;
import java.util.UUID;

public class LocalAuthenticationFilter extends OncePerRequestFilter {
    private final LocalJwtService jwtService;
    private final ProfileRepository profiles;

    public LocalAuthenticationFilter(LocalJwtService jwtService, ProfileRepository profiles) {
        this.jwtService = jwtService;
        this.profiles = profiles;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            try {
                Claims claims = jwtService.parse(header.substring(7));
                UUID id = UUID.fromString(claims.getSubject());
                Profile profile = profiles.findById(id).orElse(null);
                if (profile != null) {
                    LocalUserPrincipal principal = new LocalUserPrincipal(id, profile.getEmail(), profile.getRole());
                    var auth = new UsernamePasswordAuthenticationToken(principal, null,
                            List.of(new SimpleGrantedAuthority("ROLE_" + profile.getRole().toUpperCase())));
                    SecurityContextHolder.getContext().setAuthentication(auth);
                }
            } catch (Exception ex) {
                SecurityContextHolder.clearContext();
            }
        }
        chain.doFilter(request, response);
    }
}
