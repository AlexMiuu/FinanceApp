package com.personalfinance.sharing.dto;

import java.time.Instant;
import java.util.UUID;

/**
 * A shared goal from the caller's side. {@code saved} is what is in it now; {@code mine} and
 * {@code partners} are each person's net contribution (in minus out), which sum to {@code saved}.
 */
public record SharedGoalDto(UUID id, String name, long target, String status, boolean createdByMe, long saved,
        long mine, long partners, ProposalDto pendingProposal, Instant createdAt, Instant closedAt) {
}
