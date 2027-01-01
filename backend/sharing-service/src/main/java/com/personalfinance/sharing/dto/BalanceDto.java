package com.personalfinance.sharing.dto;

import java.util.UUID;

/**
 * Over agreed, unsettled expenses. {@code owedToMe} is signed: positive, the partner owes the
 * caller that much; negative, the caller owes the partner. {@code pendingSettlement} is the open
 * settle-up proposal, if any.
 */
public record BalanceDto(long owedToMe, int openExpenses, PersonDto partner, ProposalDto pendingSettlement,
        UUID lastSettlementId) {
}
