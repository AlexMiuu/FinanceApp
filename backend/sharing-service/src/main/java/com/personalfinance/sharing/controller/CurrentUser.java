package com.personalfinance.sharing.controller;

import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.server.ResponseStatusException;

/** The caller, from the validated JWT. user-service puts the display name in the {@code name} claim. */
public final class CurrentUser {

    private static final int MAX_NAME_LENGTH = 100;

    private CurrentUser() {
    }

    public static UUID id(Jwt jwt) {
        if (jwt == null || jwt.getSubject() == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        try {
            return UUID.fromString(jwt.getSubject());
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Malformed token subject");
        }
    }

    /** Falls back to the part of the email before the @, then to a neutral word, never to nothing. */
    public static String name(Jwt jwt) {
        String name = jwt == null ? null : jwt.getClaimAsString("name");
        if (name == null || name.isBlank()) {
            String email = jwt == null ? null : jwt.getClaimAsString("email");
            name = email == null || email.isBlank() ? "Your partner" : email.split("@")[0];
        }
        String trimmed = name.trim();
        return trimmed.length() > MAX_NAME_LENGTH ? trimmed.substring(0, MAX_NAME_LENGTH) : trimmed;
    }
}
