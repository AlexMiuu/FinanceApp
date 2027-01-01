package com.personalfinance.sharing.mapper;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Component;

import com.personalfinance.sharing.dto.InvitationDto;
import com.personalfinance.sharing.dto.PersonDto;
import com.personalfinance.sharing.dto.ProposalDto;
import com.personalfinance.sharing.dto.ShareDto;
import com.personalfinance.sharing.dto.SharedExpenseDto;
import com.personalfinance.sharing.dto.SharedExpenseSummaryDto;
import com.personalfinance.sharing.dto.SharedGoalSummaryDto;
import com.personalfinance.sharing.entity.ExpenseShareEntity;
import com.personalfinance.sharing.entity.InvitationEntity;
import com.personalfinance.sharing.entity.ProposalEntity;
import com.personalfinance.sharing.entity.SharedExpenseEntity;
import com.personalfinance.sharing.entity.SharedGoalEntity;
import com.personalfinance.sharing.service.ChargeCalculator;

/** Entities to DTOs, always from one viewer's side: "mine", "incoming", "paid by me". */
@Component
public class SharingMapper {

    public InvitationDto toDto(InvitationEntity invitation, UUID viewer) {
        return new InvitationDto(
                invitation.getId(),
                invitation.getToUser().equals(viewer) ? "incoming" : "outgoing",
                new PersonDto(invitation.getFromUser(), invitation.getFromName()),
                new PersonDto(invitation.getToUser(), invitation.getToName()),
                invitation.getStatus().name(),
                invitation.getCreatedAt(),
                invitation.getExpiresAt());
    }

    public ProposalDto toDto(ProposalEntity proposal, SharedExpenseEntity expense, UUID viewer) {
        return toDto(proposal, expense, null, viewer);
    }

    public ProposalDto toDto(ProposalEntity proposal, SharedExpenseEntity expense, SharedGoalEntity goal, UUID viewer) {
        return new ProposalDto(
                proposal.getId(),
                proposal.getKind().name(),
                proposal.getStatus().name(),
                new PersonDto(proposal.getProposedBy(), proposal.getProposerName()),
                proposal.getProposedBy().equals(viewer),
                proposal.getPayload(),
                expense == null ? null : toSummary(expense, viewer),
                goal == null ? null : new SharedGoalSummaryDto(goal.getId(), goal.getName(), goal.getTarget()),
                proposal.getCreatedAt(),
                proposal.getDecidedAt());
    }

    public SharedExpenseSummaryDto toSummary(SharedExpenseEntity expense, UUID viewer) {
        return new SharedExpenseSummaryDto(expense.getId(), expense.getAmount(), expense.getCategoryKey(),
                expense.getNote(), expense.getOccurredOn(), expense.getPaidBy().equals(viewer));
    }

    public SharedExpenseDto toDto(SharedExpenseEntity expense, List<ExpenseShareEntity> shares,
            ProposalEntity pendingProposal, Map<UUID, String> names, UUID viewer) {
        long myCharge = ChargeCalculator.charges(expense, shares).getOrDefault(viewer, 0L);
        return new SharedExpenseDto(
                expense.getId(),
                expense.getAmount(),
                expense.getCategoryKey(),
                expense.getNote(),
                expense.getOccurredOn(),
                new PersonDto(expense.getPaidBy(), names.getOrDefault(expense.getPaidBy(), "")),
                expense.getPaidBy().equals(viewer),
                expense.getStatus().name(),
                expense.getCreatedBy().equals(viewer),
                shares.stream().map(s -> new ShareDto(s.getUserId(), s.getShareBp(), s.getAmount())).toList(),
                myCharge,
                expense.isSettled(),
                pendingProposal == null ? null : toDto(pendingProposal, expense, viewer));
    }
}
