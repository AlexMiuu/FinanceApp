package com.personalfinance.sharing.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** GDPR Art. 20 export of this service's data about the caller. */
public record SharingDataExportDto(InviteCodeDto inviteCode, PartnershipDto partnership,
        List<InvitationDto> invitations, List<SharedExpenseDto> sharedExpenses, List<ProposalDto> proposals,
        List<SharedGoalExportDto> sharedGoals, List<ContributionExportDto> contributions) {

    public record SharedGoalExportDto(UUID id, String name, long target, String status,
            Instant createdAt, Instant closedAt) {
    }

    public record ContributionExportDto(UUID id, UUID goalId, UUID userId, String kind,
            long amount, UUID reversesId, String note, Instant createdAt) {
    }
}
