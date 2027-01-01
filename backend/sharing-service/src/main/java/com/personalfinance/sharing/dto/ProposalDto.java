package com.personalfinance.sharing.dto;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/**
 * {@code mine}: the caller made it (they can withdraw it); otherwise it waits for the caller's answer.
 * {@code expense} or {@code goal} is what it is about, when there is one.
 */
public record ProposalDto(UUID id, String kind, String status, PersonDto proposedBy, boolean mine,
        Map<String, Object> payload, SharedExpenseSummaryDto expense, SharedGoalSummaryDto goal, Instant createdAt,
        Instant decidedAt) {
}
