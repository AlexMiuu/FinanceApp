package com.personalfinance.sharing.service;

import java.util.Optional;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/**
 * Preconditions shared by the service layer, mirroring expense-service's. Every check
 * maps to the HTTP status the client should see, so a service fails fast without
 * repeating the plumbing.
 */
public final class RequestGuards {

    private RequestGuards() {
    }

    public static UUID requireUser(UUID userId) {
        if (userId == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        return userId;
    }

    public static UUID requireId(UUID id, String what) {
        if (id == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, what + " id is required");
        }
        return id;
    }

    public static <T> T requireBody(T body) {
        if (body == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Request body is required");
        }
        return body;
    }

    public static long requireAmount(Long amount) {
        if (amount == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Amount is required");
        }
        if (amount <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Amount must be positive");
        }
        return amount;
    }

    public static <T> T requireFound(Optional<T> value, String message) {
        return value.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, message));
    }

    public static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }

    public static ResponseStatusException forbidden(String message) {
        return new ResponseStatusException(HttpStatus.FORBIDDEN, message);
    }

    public static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
