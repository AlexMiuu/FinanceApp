package com.personalfinance.sharing.dto;

import java.time.Instant;
import java.util.UUID;

/** {@code direction}: incoming | outgoing, from the caller's side. */
public record InvitationDto(UUID id, String direction, PersonDto from, PersonDto to, String status,
        Instant createdAt, Instant expiresAt) {
}
