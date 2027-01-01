package com.personalfinance.sharing.service;

import static com.personalfinance.sharing.service.RequestGuards.requireUser;

import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.personalfinance.sharing.dto.InviteCodeDto;
import com.personalfinance.sharing.dto.PartnershipDto;
import com.personalfinance.sharing.dto.PersonDto;
import com.personalfinance.sharing.dto.ProposalDto;
import com.personalfinance.sharing.dto.SharedExpenseDto;
import com.personalfinance.sharing.dto.SharingDataExportDto;
import com.personalfinance.sharing.entity.ExpenseShareEntity;
import com.personalfinance.sharing.entity.PartnershipMemberEntity;
import com.personalfinance.sharing.entity.SharedExpenseEntity;
import com.personalfinance.sharing.events.Events;
import com.personalfinance.sharing.mapper.SharingMapper;
import com.personalfinance.sharing.repository.ExpenseShareRepository;
import com.personalfinance.sharing.repository.GoalContributionRepository;
import com.personalfinance.sharing.repository.IncomeProjectionRepository;
import com.personalfinance.sharing.repository.InvitationRepository;
import com.personalfinance.sharing.repository.InviteCodeRepository;
import com.personalfinance.sharing.repository.ProposalRepository;
import com.personalfinance.sharing.repository.SharedExpenseRepository;
import com.personalfinance.sharing.repository.SharedGoalRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class PrivacyService {

    private final PartnershipService partnerships;
    private final InviteCodeRepository codes;
    private final InvitationRepository invitations;
    private final SharedExpenseRepository expenses;
    private final ExpenseShareRepository shares;
    private final ProposalRepository proposals;
    private final IncomeProjectionRepository incomes;
    private final SharedGoalRepository goals;
    private final GoalContributionRepository contributions;
    private final SharingMapper mapper;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    /**
     * D5: erasing either person deletes everything the two shared, the partner's view included.
     * The partner is told sharing ended, with no figures. Then this service's own rows for the
     * user go: their code and every invitation to or from them.
     */
    @Transactional
    public void eraseUserData(UUID erasureRequestId, UUID userId) {
        requireUser(userId);
        partnerships.membershipOf(userId)
                .ifPresent(m -> partnerships.end(m, userId, null, PartnershipService.ENDED_ERASED));
        invitations.deleteInvolving(userId);
        codes.deleteById(userId);
        incomes.deleteById(userId);
        events.publishEvent(new Events.ErasureCompleted(erasureRequestId, userId, "sharing", clock.instant()));
    }

    @Transactional(readOnly = true)
    public SharingDataExportDto exportUserData(UUID userId) {
        requireUser(userId);
        InviteCodeDto code = codes.findById(userId)
                .map(c -> new InviteCodeDto(InviteCodes.display(c.getCode()), c.getRotatedAt()))
                .orElse(null);
        Optional<Membership> membership = partnerships.membershipOf(userId);

        PartnershipDto partnership = membership.map(m -> {
            PartnershipMemberEntity partner = m.partner();
            return new PartnershipDto("ACTIVE", m.partnershipId(),
                    new PersonDto(partner.getUserId(), partner.getDisplayName()), partner.getJoinedAt(), List.of());
        }).orElse(null);

        List<SharedExpenseEntity> allExpenses = membership
                .map(m -> expenses.findByPartnershipIdOrderByOccurredOnDesc(m.partnershipId()))
                .orElse(List.of());
        Map<UUID, List<ExpenseShareEntity>> sharesByExpense = allExpenses.isEmpty() ? Map.of()
                : shares.findBySharedExpenseIdIn(allExpenses.stream().map(SharedExpenseEntity::getId).toList())
                        .stream().collect(Collectors.groupingBy(ExpenseShareEntity::getSharedExpenseId));
        Map<UUID, String> names = membership.map(Membership::names).orElse(Map.of());
        List<SharedExpenseDto> expenseDtos = allExpenses.stream()
                .map(e -> mapper.toDto(e, sharesByExpense.getOrDefault(e.getId(), List.of()), null, names, userId))
                .toList();

        Map<UUID, SharedExpenseEntity> byId = allExpenses.stream()
                .collect(Collectors.toMap(SharedExpenseEntity::getId, Function.identity()));
        List<ProposalDto> proposalDtos = membership
                .map(m -> proposals.findByPartnershipIdOrderByCreatedAtDesc(m.partnershipId()))
                .orElse(List.of()).stream()
                .map(p -> mapper.toDto(p, p.getSharedExpenseId() == null ? null : byId.get(p.getSharedExpenseId()),
                        userId))
                .toList();

        List<SharingDataExportDto.SharedGoalExportDto> goalDtos = membership
                .map(m -> goals.findByPartnershipIdOrderByCreatedAtAsc(m.partnershipId())).orElse(List.of()).stream()
                .map(g -> new SharingDataExportDto.SharedGoalExportDto(g.getId(), g.getName(), g.getTarget(),
                        g.getStatus().name(), g.getCreatedAt(), g.getClosedAt()))
                .toList();
        List<SharingDataExportDto.ContributionExportDto> contributionDtos = membership
                .map(m -> contributions.findByPartnershipIdOrderByCreatedAtDesc(m.partnershipId())).orElse(List.of())
                .stream()
                .map(c -> new SharingDataExportDto.ContributionExportDto(c.getId(), c.getGoalId(), c.getUserId(),
                        c.getKind().name(), c.getAmount(), c.getReversesId(), c.getNote(), c.getCreatedAt()))
                .toList();

        return new SharingDataExportDto(code, partnership,
                invitations.findInvolving(userId).stream().map(i -> mapper.toDto(i, userId)).toList(),
                expenseDtos, proposalDtos, goalDtos, contributionDtos);
    }
}
