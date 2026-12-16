package com.finance.collecting.security;

public record AuthenticatedUser(Long id, String username, String fullName, String role) {

    public boolean isAdmin() {
        return "admin".equalsIgnoreCase(role);
    }
}
