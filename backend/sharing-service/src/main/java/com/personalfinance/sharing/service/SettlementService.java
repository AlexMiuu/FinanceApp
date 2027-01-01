package com.personalfinance.sharing.service;

import static com.personalfinance.sharing.service.RequestGuards.conflict;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.personalfinance.sharing.dto.BalanceDto;
import com.personalfinance.sharing.dto.PersonDto;
import com.personalfinance.sharing.entity.ExpenseShareEntity;
import com.personalfinance.sharing.entity.PartnershipMemberEntity;
import com.personalfinance.sharing.entity.ProposalEntity;
import com.personalfinance.sharing.entity.ProposalKind;
import com.personalfinance.sharing.entity.ProposalStatus;
import com.personalfinance.sharing.entity.SettlementEntity;
import com.personalfinance.sharing.entity.SharedExpenseEntity;
import com.personalfinance.sharing.mapper.SharingMapper;
import com.personalfinance.sharing.repository.ExpenseShareRepository;
import com.personalfinance.sharing.repository.ProposalRepository;
import com.personalfinance.sharing.repository.SettlementRepository;
import com.personalfinance.sharing.repository.SharedExpenseRepository;

import lombok.RequiredArgsConstructor;

/**
 * Who owes whom, and settling up. Settling is a proposal like any other (D2): one person asks,
 * the other agrees, and only then are the expenses marked settled. Argali records that the money
 * changed hands; it never moves it.
 */
@Service
@RequiredArgsConstructor
public class SettlementService {

    private final PartnershipService partnerships;
    private final SharedExpenseRepository expenses;
    private final ExpenseShareRepository shares;
    private final ProposalRepository proposals;
    private final SettlementRepository settlements;
    private final ProposalAnnouncer announcer;
    private final SharingMapper mapper;
    private final Clock clock;

    @Transactional(readOnly = true)
    public ResponseEntity<?> balance(UUID userId) {
        Membership membership = partnerships.requireMembership(userId);
        List<SharedExpenseEntity> open = expenses.findOpen(membership.partnershipId());
        long owedToMe = nets(open).getOrDefault(userId, 0L);
        PartnershipMemberEntity partner = membership.partner();
        ProposalEntity pending = pendingSettlement(membership).orElse(null);
        UUID last = settlements.findByPartnershipIdOrderBySettledAtDesc(membership.partnershipId()).stream()
                .findFirst().map(SettlementEntity::getId).orElse(null);
        return ResponseEntity.ok(new BalanceDto(owedToMe, open.size(),
                new PersonDto(partner.getUserId(), partner.getDisplayName()),
                pending == null ? null : mapper.toDto(pending, null, userId), last));
    }

    /** Asks the partner to settle everything agreed and unsettled, at today's balance. */
    @Transactional
    public ResponseEntity<?> propose(UUID userId, String name) {
        Membership membership = partnerships.requireMembership(userId);
        if (pendingSettlement(membership).isPresent()) {
            throw conflict("A settle-up is already waiting for an answer");
        }
        List<SharedExpenseEntity> open = expenses.findOpen(membership.partnershipId());
        if (open.isEmpty()) {
            throw conflict("Nothing to settle");
        }
        List<UUID> openIds = open.stream().map(SharedExpenseEntity::getId).toList();
        if (!proposals.findBySharedExpenseIdInAndStatus(openIds, ProposalStatus.PENDING).isEmpty()) {
            throw conflict("Some expenses have open proposals. Answer them first");
        }

        long owedToMe = nets(open).getOrDefault(userId, 0L);
        UUID partner = membership.partner().getUserId();
        UUID from = owedToMe >= 0 ? partner : userId;
        UUID to = owedToMe >= 0 ? userId : partner;
        ProposalEntity proposal = proposals.save(new ProposalEntity(membership.partnershipId(), ProposalKind.SETTLE,
                null, ProposalPayloads.settlement(openIds, Math.abs(owedToMe), from, to), userId, name,
                clock.instant()));
        announcer.announce("created", proposal, null, membership, userId, name);
        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toDto(proposal, null, userId));
    }

    /**
     * Called when the partner agrees. The expenses cannot have changed since the proposal: while
     * it is open, nothing it covers can be removed or re-split.
     */
    public SettlementEntity applyAccepted(ProposalEntity proposal, Instant now) {
        List<SharedExpenseEntity> covered = expenses.findAllById(ProposalPayloads.expenseIds(proposal));
        if (covered.stream().anyMatch(e -> !e.isOpen())) {
            throw conflict("Those expenses changed since the settle-up was proposed");
        }
        Map<String, Object> payload = proposal.getPayload();
        SettlementEntity settlement = settlements.save(new SettlementEntity(proposal.getPartnershipId(),
                ProposalPayloads.uuid(payload.get("fromUser")), ProposalPayloads.uuid(payload.get("toUser")),
                ((Number) payload.get("amount")).longValue(), proposal.getId(), now));
        covered.forEach(expense -> expense.settle(settlement.getId(), now));
        return settlement;
    }

    private Map<UUID, Long> nets(List<SharedExpenseEntity> open) {
        Map<UUID, List<ExpenseShareEntity>> byExpense = open.isEmpty() ? Map.of()
                : shares.findBySharedExpenseIdIn(open.stream().map(SharedExpenseEntity::getId).toList()).stream()
                        .collect(Collectors.groupingBy(ExpenseShareEntity::getSharedExpenseId));
        return BalanceCalculator.nets(open, byExpense);
    }

    private Optional<ProposalEntity> pendingSettlement(Membership membership) {
        return proposals.findByPartnershipIdAndKindAndStatus(membership.partnershipId(), ProposalKind.SETTLE,
                ProposalStatus.PENDING).stream().findFirst();
    }
}
