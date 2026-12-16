package com.finance.collecting.security;

import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class CurrentUserProvider {

    public Optional<AuthenticatedUser> getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && auth.getPrincipal() instanceof AuthenticatedUser user) {
            return Optional.of(user);
        }
        return Optional.empty();
    }

    public boolean isAdmin() {
        return getCurrentUser().map(AuthenticatedUser::isAdmin).orElse(false);
    }

    public void requireAdmin(String actionDescription) {
        getCurrentUser().ifPresent(user -> {
            if (!user.isAdmin()) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Only admin users can " + actionDescription
                );
            }
        });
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
