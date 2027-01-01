package com.personalfinance.sharing.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.personalfinance.sharing.dto.ContributionDto;
import com.personalfinance.sharing.dto.ContributionRequestDto;
import com.personalfinance.sharing.dto.SharedGoalDto;
import com.personalfinance.sharing.dto.SharedGoalRequestDto;
import com.personalfinance.sharing.entity.ContributionKind;
import com.personalfinance.sharing.entity.GoalContributionEntity;
import com.personalfinance.sharing.entity.PartnershipMemberEntity;
import com.personalfinance.sharing.entity.ProposalEntity;
import com.personalfinance.sharing.entity.ProposalKind;
import com.personalfinance.sharing.entity.ProposalStatus;
import com.personalfinance.sharing.entity.SharedGoalEntity;
import com.personalfinance.sharing.entity.SharedGoalStatus;
import com.personalfinance.sharing.events.Events;
import com.personalfinance.sharing.mapper.SharingMapper;
import com.personalfinance.sharing.repository.GoalContributionRepository;
import com.personalfinance.sharing.repository.ProposalRepository;
import com.personalfinance.sharing.repository.SharedGoalRepository;

class GoalServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-28T10:00:00Z");

    private final UUID partnershipId = UUID.randomUUID();
    private final UUID ana = UUID.randomUUID();
    private final UUID mihai = UUID.randomUUID();
    private final Clock clock = Clock.fixed(NOW, ZoneOffset.UTC);

    private SharedGoalRepository goals;
    private GoalContributionRepository contributions;
    private ProposalRepository proposals;
    private List<Object> published;
    private List<GoalContributionEntity> log;
    private List<ProposalEntity> savedProposals;
    private GoalService service;
    private SharedGoalEntity seaside;

    @BeforeEach
    void setUp() {
        PartnershipService partnerships = mock(PartnershipService.class);
        goals = mock(SharedGoalRepository.class);
        contributions = mock(GoalContributionRepository.class);
        proposals = mock(ProposalRepository.class);
        published = new ArrayList<>();
        log = new ArrayList<>();
        savedProposals = new ArrayList<>();
        List<PartnershipMemberEntity> both = List.of(new PartnershipMemberEntity(partnershipId, ana, "Ana", NOW),
                new PartnershipMemberEntity(partnershipId, mihai, "Mihai", NOW));
        when(partnerships.requireMembership(ana)).thenReturn(new Membership(partnershipId, ana, both));
        when(partnerships.requireMembership(mihai)).thenReturn(new Membership(partnershipId, mihai, both));
        when(goals.save(any())).thenAnswer(i -> i.getArgument(0));
        when(proposals.save(any())).thenAnswer(i -> {
            savedProposals.add(i.getArgument(0));
            return i.getArgument(0);
        });
        when(contributions.save(any())).thenAnswer(i -> {
            log.add(i.getArgument(0));
            return i.getArgument(0);
        });
        when(contributions.findByGoalIdOrderByCreatedAtAsc(any())).thenAnswer(i -> List.copyOf(log));
        when(contributions.findByGoalIdIn(any())).thenAnswer(i -> List.copyOf(log));
        when(contributions.findByPartnershipIdOrderByCreatedAtDesc(partnershipId)).thenAnswer(i -> List.copyOf(log));

        seaside = new SharedGoalEntity(partnershipId, "Seaside", 300_000, ana, NOW);
        seaside.moveTo(SharedGoalStatus.ACTIVE, NOW);
        when(goals.findForContribution(seaside.getId(), partnershipId)).thenReturn(Optional.of(seaside));
        when(goals.findByIdAndPartnershipId(seaside.getId(), partnershipId)).thenReturn(Optional.of(seaside));
        when(goals.findByPartnershipIdOrderByCreatedAtAsc(partnershipId)).thenReturn(List.of(seaside));

        service = new GoalService(partnerships, goals, contributions, proposals,
                new ProposalAnnouncer(published::add, clock), new SharingMapper(), published::add, clock);
    }

    private static HttpStatus statusOf(Throwable thrown) {
        return HttpStatus.valueOf(((ResponseStatusException) thrown).getStatusCode().value());
    }

    private SharedGoalDto put(UUID who, String kind, long amount) {
        return (SharedGoalDto) service.contribute(who, who.equals(ana) ? "Ana" : "Mihai", seaside.getId(),
                new ContributionRequestDto(amount, kind, null)).getBody();
    }

    @Test
    void proposingAGoalWaitsForThePartner() {
        SharedGoalDto dto = (SharedGoalDto) service.propose(ana, "Ana", new SharedGoalRequestDto(" Winter coat ", 120_000L))
                .getBody();

        assertThat(dto.status()).isEqualTo("PROPOSED");
        assertThat(dto.name()).isEqualTo("Winter coat");
        assertThat(savedProposals).singleElement().satisfies(p -> {
            assertThat(p.getKind()).isEqualTo(ProposalKind.CREATE_GOAL);
            assertThat(p.getSharedGoalId()).isEqualTo(dto.id());
        });
        assertThat(published).singleElement().isInstanceOfSatisfying(Events.ProposalEvent.class, e -> {
            assertThat(e.amount()).isEqualTo(120_000L);
            assertThat(e.note()).isEqualTo("Winter coat");
            assertThat(e.recipients()).containsExactly(mihai);
        });
    }

    @Test
    void eachPersonsMoneyIsLoggedAtOnceAndCountedSeparately() {
        put(ana, "DEPOSIT", 60_000);
        SharedGoalDto dto = put(mihai, "DEPOSIT", 50_000);

        // From Mihai's side: 1 100 saved, 500 his, 600 Ana's
        assertThat(dto.saved()).isEqualTo(110_000L);
        assertThat(dto.mine()).isEqualTo(50_000L);
        assertThat(dto.partners()).isEqualTo(60_000L);
        assertThat(published).filteredOn(Events.ContributionEvent.class::isInstance).hasSize(2)
                .last().isInstanceOfSatisfying(Events.ContributionEvent.class, e -> {
                    assertThat(e.goalName()).isEqualTo("Seaside");
                    assertThat(e.recipients()).containsExactly(ana);
                });
    }

    @Test
    void nobodyTakesOutMoreThanTheyPutIn() {
        put(ana, "DEPOSIT", 60_000);
        put(mihai, "DEPOSIT", 50_000);

        assertThatThrownBy(() -> put(ana, "WITHDRAWAL", 60_001))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));
        assertThat(put(ana, "WITHDRAWAL", 60_000).mine()).isZero();
    }

    @Test
    void reversingCancelsOnlyYourOwnEntryOnceAndNeverBelowZero() {
        put(ana, "DEPOSIT", 60_000);
        GoalContributionEntity deposit = log.get(0);

        assertThatThrownBy(() -> service.reverse(mihai, "Mihai", seaside.getId(), deposit.getId()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.FORBIDDEN));

        put(ana, "WITHDRAWAL", 20_000);
        assertThatThrownBy(() -> service.reverse(ana, "Ana", seaside.getId(), deposit.getId()))
                .as("reversing the deposit would leave Ana below zero")
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));

        GoalContributionEntity withdrawal = log.get(1);
        SharedGoalDto after = (SharedGoalDto) service.reverse(ana, "Ana", seaside.getId(), withdrawal.getId()).getBody();
        assertThat(after.mine()).isEqualTo(60_000L);
        assertThat(log.get(2).getKind()).isEqualTo(ContributionKind.REVERSAL);

        assertThatThrownBy(() -> service.reverse(ana, "Ana", seaside.getId(), withdrawal.getId()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));
        assertThatThrownBy(() -> service.reverse(ana, "Ana", seaside.getId(), log.get(2).getId()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));
    }

    @Test
    void moneyOnlyMovesInAnOpenAgreedGoal() {
        seaside.moveTo(SharedGoalStatus.CLOSED, NOW);
        assertThatThrownBy(() -> put(ana, "DEPOSIT", 100))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));

        seaside.moveTo(SharedGoalStatus.ACTIVE, NOW);
        when(proposals.existsBySharedGoalIdAndStatus(seaside.getId(), ProposalStatus.PENDING)).thenReturn(true);
        assertThatThrownBy(() -> put(ana, "DEPOSIT", 100))
                .as("closing is waiting for an answer")
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));
        verify(contributions, never()).save(any());
    }

    @Test
    void theLogForAPeriodMarksReversedEntriesAndWhoseTheyAre() {
        put(ana, "DEPOSIT", 60_000);
        put(mihai, "DEPOSIT", 50_000);
        service.reverse(mihai, "Mihai", seaside.getId(), log.get(1).getId());

        @SuppressWarnings("unchecked")
        List<ContributionDto> entries = (List<ContributionDto>) service
                .log(ana, LocalDate.of(2026, 12, 1), LocalDate.of(2027, 1, 1), null).getBody();

        assertThat(entries).hasSize(3);
        assertThat(entries).filteredOn(ContributionDto::mine).singleElement()
                .satisfies(e -> assertThat(e.signedAmount()).isEqualTo(60_000L));
        assertThat(entries).filteredOn(ContributionDto::reversed).singleElement()
                .satisfies(e -> assertThat(e.by().name()).isEqualTo("Mihai"));
        assertThat(entries).filteredOn(e -> e.kind().equals("REVERSAL")).singleElement()
                .satisfies(e -> assertThat(e.signedAmount()).isEqualTo(-50_000L));
    }

    @Test
    void theLogAsksForASensiblePeriod() {
        assertThatThrownBy(() -> service.log(ana, LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 1), null))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.BAD_REQUEST));
        assertThatThrownBy(() -> service.log(ana, LocalDate.of(2024, 1, 1), LocalDate.of(2026, 1, 1), null))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.BAD_REQUEST));
        assertThatThrownBy(() -> service.log(ana, LocalDate.of(2026, 12, 1), LocalDate.of(2027, 1, 1), UUID.randomUUID()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void closingAGoalIsAProposalAndOnlyOneAtATime() {
        service.proposeClose(ana, "Ana", seaside.getId());
        assertThat(savedProposals).singleElement().extracting(ProposalEntity::getKind).isEqualTo(ProposalKind.CLOSE_GOAL);

        when(proposals.existsBySharedGoalIdAndStatus(seaside.getId(), ProposalStatus.PENDING)).thenReturn(true);
        assertThatThrownBy(() -> service.proposeClose(mihai, "Mihai", seaside.getId()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));
    }
}
