package com.personalfinance.sharing.dto;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * One shared expense as the caller sees it. {@code myCharge} is what it counts against the
 * caller's own day right now (docs/shared-design.md D4); {@code shares} is the agreed split,
 * empty until both have agreed. {@code settled}: covered by an agreed settle-up, so it can no longer
 * change. {@code pendingProposal} is the open question about it, if any.
 */
public record SharedExpenseDto(UUID id, long amount, String category, String note, LocalDate occurredOn,
        PersonDto paidBy, boolean paidByMe, String status, boolean createdByMe, List<ShareDto> shares,
        long myCharge, boolean settled, ProposalDto pendingProposal) {
}
