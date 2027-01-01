package com.personalfinance.sharing.dto;

import java.time.Instant;
import java.util.UUID;

/**
 * One line of the contribution log. {@code signedAmount} is its effect on the goal: positive in,
 * negative out; a REVERSAL carries the opposite of the entry it cancels. {@code reversed}: a later
 * REVERSAL cancels this entry. {@code mine}: the caller wrote it (and so may reverse it).
 */
public record ContributionDto(UUID id, UUID goalId, String goalName, PersonDto by, boolean mine, String kind,
        long amount, long signedAmount, UUID reversesId, boolean reversed, String note, Instant createdAt) {
}
