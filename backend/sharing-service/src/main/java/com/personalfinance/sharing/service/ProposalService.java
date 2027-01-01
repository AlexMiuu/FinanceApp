package com.personalfinance.sharing.service;

import static com.personalfinance.sharing.service.RequestGuards.conflict;
import static com.personalfinance.sharing.service.RequestGuards.forbidden;
import static com.personalfinance.sharing.service.RequestGuards.requireFound;
import static com.personalfinance.sharing.service.RequestGuards.requireId;

import java.time.Clock;
import java.time.Instant;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.personalfinance.sharing.entity.Decision;
import com.personalfinance.sharing.entity.ExpenseShareEntity;
import com.personalfinance.sharing.entity.ProposalEntity;
import com.personalfinance.sharing.entity.ProposalKind;
import com.personalfinance.sharing.entity.ProposalResponseEntity;
import com.personalfinance.sharing.entity.ProposalStatus;
import com.personalfinance.sharing.entity.SharedExpenseEntity;
import com.personalfinance.sharing.entity.SharedExpenseStatus;
import com.personalfinance.sharing.entity.SharedGoalEntity;
import com.personalfinance.sharing.entity.SharedGoalStatus;
import com.personalfinance.sharing.mapper.SharingMapper;
import com.personalfinance.sharing.repository.ExpenseShareRepository;
import com.personalfinance.sharing.repository.ProposalRepository;
import com.personalfinance.sharing.repository.ProposalResponseRepository;
import com.personalfinance.sharing.repository.SharedExpenseRepository;
import com.personalfinance.sharing.repository.SharedGoalRepository;

import lombok.RequiredArgsConstructor;

/**
 * Answers to proposals. A proposal passes once every other member has accepted it, and fails
 * as soon as one declines; with two people that is one answer either way (D2, D3). The proposer
 * can withdraw it while it is open. Two people answering at once are serialised by the
 * optimistic lock on the proposal and the expense: the loser gets 409 and the current state.
 */
@Service
@RequiredArgsConstructor
public class ProposalService {

    private final PartnershipService partnerships;
    private final ProposalRepository proposals;
    private final ProposalResponseRepository responses;
    private final SharedExpenseRepository expenses;
    private final SharedGoalRepository goals;
    private final ExpenseShareRepository shares;
    private final ExpenseChanges expenseChanges;
    private final SettlementService settlements;
    private final ProposalAnnouncer announcer;
    private final SharingMapper mapper;
    private final Clock clock;

    @Transactional
    public ResponseEntity<?> accept(UUID userId, String name, UUID proposalId) {
        Membership membership = partnerships.requireMembership(userId);
        ProposalEntity proposal = answerable(membership, proposalId);
        Instant now = clock.instant();
        responses.save(new ProposalResponseEntity(proposal.getId(), userId, Decision.ACCEPTED, now));

        Set<UUID> accepted = responses.findByProposalId(proposal.getId()).stream()
                .filter(r -> r.getDecision() == Decision.ACCEPTED)
                .map(ProposalResponseEntity::getUserId)
                .collect(Collectors.toSet());
        boolean everyoneAgreed = membership.memberIds().stream()
                .filter(member -> !member.equals(proposal.getProposedBy()))
                .allMatch(accepted::contains);
        SharedExpenseEntity expense = expenseOf(proposal);
        SharedGoalEntity goal = goalOf(proposal);
        if (everyoneAgreed) {
            proposal.decide(ProposalStatus.ACCEPTED, now);
            applyAccepted(proposal, expense, goal, now);
            announcer.announce("accepted", proposal, expense, goal, membership, userId, name);
        }
        return ResponseEntity.ok(mapper.toDto(proposal, expense, goal, userId));
    }

    @Transactional
    public ResponseEntity<?> decline(UUID userId, String name, UUID proposalId) {
        Membership membership = partnerships.requireMembership(userId);
        ProposalEntity proposal = answerable(membership, proposalId);
        Instant now = clock.instant();
        responses.save(new ProposalResponseEntity(proposal.getId(), userId, Decision.DECLINED, now));
        proposal.decide(ProposalStatus.DECLINED, now);
        SharedExpenseEntity expense = expenseOf(proposal);
        SharedGoalEntity goal = goalOf(proposal);
        if (proposal.getKind() == ProposalKind.CREATE_EXPENSE) {
            expense.moveTo(SharedExpenseStatus.DECLINED, now);
            expenseChanges.announce(expense);
        }
        if (proposal.getKind() == ProposalKind.CREATE_GOAL) {
            goal.moveTo(SharedGoalStatus.DECLINED, now);
        }
        announcer.announce("declined", proposal, expense, goal, membership, userId, name);
        return ResponseEntity.ok(mapper.toDto(proposal, expense, goal, userId));
    }

    /** The proposer's undo. Withdrawing a new expense removes it, as if never proposed. */
    @Transactional
    public ResponseEntity<?> withdraw(UUID userId, String name, UUID proposalId) {
        Membership membership = partnerships.requireMembership(userId);
        ProposalEntity proposal = pendingIn(membership, proposalId);
        if (!proposal.getProposedBy().equals(userId)) {
            throw forbidden("Only the person who proposed it can withdraw it");
        }
        Instant now = clock.instant();
        proposal.decide(ProposalStatus.WITHDRAWN, now);
        SharedExpenseEntity expense = expenseOf(proposal);
        SharedGoalEntity goal = goalOf(proposal);
        if (proposal.getKind() == ProposalKind.CREATE_EXPENSE) {
            expense.moveTo(SharedExpenseStatus.DELETED, now);
            expenseChanges.announce(expense);
        }
        if (proposal.getKind() == ProposalKind.CREATE_GOAL) {
            goal.moveTo(SharedGoalStatus.WITHDRAWN, now);
        }
        announcer.announce("withdrawn", proposal, expense, goal, membership, userId, name);
        return ResponseEntity.ok(mapper.toDto(proposal, expense, goal, userId));
    }

    private void applyAccepted(ProposalEntity proposal, SharedExpenseEntity expense, SharedGoalEntity goal,
            Instant now) {
        switch (proposal.getKind()) {
            case CREATE_EXPENSE -> {
                writeShares(expense, ProposalPayloads.sharesBp(proposal));
                expense.moveTo(SharedExpenseStatus.ACTIVE, now);
                expenseChanges.announce(expense);
            }
            case CHANGE_SPLIT -> {
                writeShares(expense, ProposalPayloads.sharesBp(proposal));
                expenseChanges.announce(expense);
            }
            case DELETE_EXPENSE -> {
                expense.moveTo(SharedExpenseStatus.DELETED, now);
                expenseChanges.announce(expense);
            }
            case SETTLE -> settlements.applyAccepted(proposal, now);
            case CREATE_GOAL -> goal.moveTo(SharedGoalStatus.ACTIVE, now);
            case CLOSE_GOAL -> goal.moveTo(SharedGoalStatus.CLOSED, now);
        }
    }

    private void writeShares(SharedExpenseEntity expense, Map<UUID, Integer> sharesBp) {
        shares.deleteBySharedExpenseId(expense.getId());
        shares.flush();
        Map<UUID, Long> amounts = SplitCalculator.amounts(expense.getAmount(), expense.getPaidBy(), sharesBp);
        amounts.forEach((member, amount) -> shares.save(
                new ExpenseShareEntity(expense.getId(), member, sharesBp.get(member), amount)));
        // The split is the expense's state too: bumping its version makes a concurrent answer lose.
        expense.moveTo(expense.getStatus(), clock.instant());
    }

    private ProposalEntity answerable(Membership membership, UUID proposalId) {
        ProposalEntity proposal = pendingIn(membership, proposalId);
        UUID self = membership.self();
        if (proposal.getProposedBy().equals(self)) {
            throw forbidden("You cannot answer your own proposal");
        }
        if (responses.existsByProposalIdAndUserId(proposal.getId(), self)) {
            throw conflict("You have already answered this proposal");
        }
        return proposal;
    }

    private ProposalEntity pendingIn(Membership membership, UUID proposalId) {
        requireId(proposalId, "Proposal");
        ProposalEntity proposal = requireFound(
                proposals.findByIdAndPartnershipId(proposalId, membership.partnershipId()), "Proposal not found");
        if (!proposal.isPending()) {
            throw conflict("That proposal has already been decided");
        }
        return proposal;
    }

    private SharedGoalEntity goalOf(ProposalEntity proposal) {
        return proposal.getSharedGoalId() == null ? null : goals.findById(proposal.getSharedGoalId()).orElse(null);
    }

    private SharedExpenseEntity expenseOf(ProposalEntity proposal) {
        return proposal.getSharedExpenseId() == null ? null
                : expenses.findById(proposal.getSharedExpenseId()).orElse(null);
    }
}
