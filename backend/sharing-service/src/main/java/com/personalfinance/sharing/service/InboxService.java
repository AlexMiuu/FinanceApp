package com.personalfinance.sharing.service;

import static com.personalfinance.sharing.service.RequestGuards.requireUser;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.personalfinance.sharing.dto.InboxDto;
import com.personalfinance.sharing.dto.InvitationDto;
import com.personalfinance.sharing.dto.ProposalDto;
import com.personalfinance.sharing.entity.InvitationEntity;
import com.personalfinance.sharing.entity.InvitationStatus;
import com.personalfinance.sharing.entity.ProposalEntity;
import com.personalfinance.sharing.entity.ProposalResponseEntity;
import com.personalfinance.sharing.entity.ProposalStatus;
import com.personalfinance.sharing.entity.SharedExpenseEntity;
import com.personalfinance.sharing.entity.SharedGoalEntity;
import com.personalfinance.sharing.mapper.SharingMapper;
import com.personalfinance.sharing.repository.InvitationRepository;
import com.personalfinance.sharing.repository.ProposalRepository;
import com.personalfinance.sharing.repository.ProposalResponseRepository;
import com.personalfinance.sharing.repository.SharedExpenseRepository;
import com.personalfinance.sharing.repository.SharedGoalRepository;

import lombok.RequiredArgsConstructor;

/**
 * Everything waiting on someone. This, not the notification, is the source of truth:
 * events are best-effort, so a lost notification never hides a question.
 */
@Service
@RequiredArgsConstructor
public class InboxService {

    private final PartnershipService partnerships;
    private final InvitationRepository invitations;
    private final ProposalRepository proposals;
    private final ProposalResponseRepository responses;
    private final SharedExpenseRepository expenses;
    private final SharedGoalRepository goals;
    private final SharingMapper mapper;
    private final Clock clock;

    @Transactional(readOnly = true)
    public ResponseEntity<?> inbox(UUID userId) {
        requireUser(userId);
        Instant now = clock.instant();
        List<InvitationDto> incoming = openInvitations(
                invitations.findByToUserAndStatusOrderByCreatedAtDesc(userId, InvitationStatus.PENDING), now, userId);
        List<InvitationDto> sent = openInvitations(
                invitations.findByFromUserAndStatusOrderByCreatedAtDesc(userId, InvitationStatus.PENDING), now, userId);

        Optional<Membership> membership = partnerships.membershipOf(userId);
        List<ProposalEntity> pending = membership
                .map(m -> proposals.findByPartnershipIdAndStatusOrderByCreatedAtDesc(m.partnershipId(),
                        ProposalStatus.PENDING))
                .orElse(List.of());
        Map<UUID, SharedExpenseEntity> expensesById = expenses.findAllById(pending.stream()
                        .map(ProposalEntity::getSharedExpenseId).filter(Objects::nonNull).toList())
                .stream().collect(Collectors.toMap(SharedExpenseEntity::getId, Function.identity()));

        Map<UUID, SharedGoalEntity> goalsById = goals.findAllById(pending.stream()
                        .map(ProposalEntity::getSharedGoalId).filter(Objects::nonNull).toList())
                .stream().collect(Collectors.toMap(SharedGoalEntity::getId, Function.identity()));

        List<ProposalDto> awaitingMe = pending.stream()
                .filter(p -> !p.getProposedBy().equals(userId) && !answeredBy(p, userId))
                .map(p -> mapper.toDto(p, expensesById.get(p.getSharedExpenseId()),
                        goalsById.get(p.getSharedGoalId()), userId))
                .toList();
        List<ProposalDto> awaitingPartner = pending.stream()
                .filter(p -> p.getProposedBy().equals(userId) || answeredBy(p, userId))
                .map(p -> mapper.toDto(p, expensesById.get(p.getSharedExpenseId()),
                        goalsById.get(p.getSharedGoalId()), userId))
                .toList();
        return ResponseEntity.ok(new InboxDto(incoming, awaitingMe, sent, awaitingPartner,
                incoming.size() + awaitingMe.size()));
    }

    private boolean answeredBy(ProposalEntity proposal, UUID userId) {
        Set<UUID> answered = responses.findByProposalId(proposal.getId()).stream()
                .map(ProposalResponseEntity::getUserId).collect(Collectors.toSet());
        return answered.contains(userId);
    }

    private List<InvitationDto> openInvitations(List<InvitationEntity> found,
            Instant now, UUID viewer) {
        return found.stream().filter(i -> i.isOpen(now)).map(i -> mapper.toDto(i, viewer)).toList();
    }
}
