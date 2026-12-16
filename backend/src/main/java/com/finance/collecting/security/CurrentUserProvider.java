package com.finance.collecting.security;

import java.util.Optional;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
public class CurrentUserProvider {

    public Optional<AuthenticatedUser> getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && auth.getPrincipal() instanceof AuthenticatedUser user) {
            return Optional.of(user);
        }
        return Optional.empty();
    }

    public String resolveUserId(String fallback) {
        return getCurrentUser()
                .map(u -> String.valueOf(u.id()))
                .orElseGet(() -> fallback != null && !fallback.isBlank() ? fallback : "system");
    }

    public String resolveUserName(String fallback) {
        return getCurrentUser()
                .map(AuthenticatedUser::fullName)
                .orElseGet(() -> fallback != null && !fallback.isBlank() ? fallback : "System");
    }
}
