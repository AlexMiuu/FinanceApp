package com.personalfinance.sharing.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.personalfinance.sharing.dto.SharedExpenseDto;
import com.personalfinance.sharing.dto.SharedExpenseRequestDto;
import com.personalfinance.sharing.dto.SplitChangeRequestDto;
import com.personalfinance.sharing.entity.CategoryKey;
import com.personalfinance.sharing.entity.ExpenseShareEntity;
import com.personalfinance.sharing.entity.PartnershipMemberEntity;
import com.personalfinance.sharing.entity.ProposalEntity;
import com.personalfinance.sharing.entity.ProposalKind;
import com.personalfinance.sharing.entity.ProposalStatus;
import com.personalfinance.sharing.entity.SharedExpenseEntity;
import com.personalfinance.sharing.entity.SharedExpenseStatus;
import com.personalfinance.sharing.events.Events;
import com.personalfinance.sharing.mapper.SharingMapper;
import com.personalfinance.sharing.repository.ExpenseShareRepository;
import com.personalfinance.sharing.repository.ProposalRepository;
import com.personalfinance.sharing.repository.SharedExpenseRepository;

class SharedExpenseServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-28T10:00:00Z");

    private final UUID partnershipId = UUID.randomUUID();
    private final UUID ana = UUID.randomUUID();
    private final UUID mihai = UUID.randomUUID();
    private final Clock clock = Clock.fixed(NOW, ZoneOffset.UTC);

    private PartnershipService partnerships;
    private SharedExpenseRepository expenses;
    private ExpenseShareRepository shares;
    private ProposalRepository proposals;
    private List<Object> published;
    private List<ProposalEntity> savedProposals;
    private SharedExpenseService service;

    @BeforeEach
    void setUp() {
        partnerships = mock(PartnershipService.class);
        expenses = mock(SharedExpenseRepository.class);
        shares = mock(ExpenseShareRepository.class);
        proposals = mock(ProposalRepository.class);
        published = new ArrayList<>();
        savedProposals = new ArrayList<>();
        List<PartnershipMemberEntity> both = List.of(new PartnershipMemberEntity(partnershipId, ana, "Ana", NOW),
                new PartnershipMemberEntity(partnershipId, mihai, "Mihai", NOW));
        when(partnerships.requireMembership(ana)).thenReturn(new Membership(partnershipId, ana, both));
        when(expenses.save(any())).thenAnswer(i -> i.getArgument(0));
        when(expenses.saveAndFlush(any())).thenAnswer(i -> i.getArgument(0));
        when(proposals.save(any())).thenAnswer(i -> {
            savedProposals.add(i.getArgument(0));
            return i.getArgument(0);
        });
        service = new SharedExpenseService(partnerships, expenses, shares, proposals,
                new ExpenseChanges(expenses, shares, published::add, clock), new ProposalAnnouncer(published::add, clock),
                new SharingMapper(), clock);
    }

    private static HttpStatus statusOf(Throwable thrown) {
        return HttpStatus.valueOf(((ResponseStatusException) thrown).getStatusCode().value());
    }

    private SharedExpenseRequestDto request(String paidBy) {
        return new SharedExpenseRequestDto(12_000L, "food", " Groceries ", LocalDate.of(2026, 12, 27), paidBy);
    }

    @Test
    void proposingAnExpenseIPaidCountsInFullForMeUntilMihaiAnswers() {
        // When Ana proposes 120 lei she paid
        SharedExpenseDto dto = (SharedExpenseDto) service.propose(ana, "Ana", request("me")).getBody();

        // Then it waits as a proposal at halves, and meanwhile counts in full against Ana
        assertThat(dto.status()).isEqualTo("PROPOSED");
        assertThat(dto.myCharge()).isEqualTo(12_000L);
        assertThat(dto.note()).isEqualTo("Groceries");
        assertThat(savedProposals).singleElement().satisfies(p -> {
            assertThat(p.getKind()).isEqualTo(ProposalKind.CREATE_EXPENSE);
            assertThat(ProposalPayloads.sharesBp(p)).containsEntry(ana, 5000).containsEntry(mihai, 5000);
        });
        assertThat(published).anySatisfy(e -> assertThat(e).isInstanceOfSatisfying(Events.ProposalEvent.class,
                p -> assertThat(p.recipients()).containsExactly(mihai)));
    }

    @Test
    void proposingAnExpenseMihaiPaidCountsForNobodyUntilHeAgrees() {
        SharedExpenseDto dto = (SharedExpenseDto) service.propose(ana, "Ana", request("partner")).getBody();

        assertThat(dto.paidByMe()).isFalse();
        assertThat(dto.myCharge()).isZero();
        assertThat(published).anySatisfy(e -> assertThat(e).isInstanceOfSatisfying(Events.ExpenseChanged.class,
                changed -> assertThat(changed.charges()).isEmpty()));
    }

    @Test
    void theProposerCanChooseTheSplitFromTheirOwnSide() {
        SharedExpenseRequestDto sixtyForty = new SharedExpenseRequestDto(10_000L, "home", "Rent",
                LocalDate.of(2026, 12, 1), "me", 6000);

        service.propose(ana, "Ana", sixtyForty);

        assertThat(ProposalPayloads.sharesBp(savedProposals.get(0))).containsEntry(ana, 6000).containsEntry(mihai, 4000);
        assertThat(published).anySatisfy(e -> assertThat(e).isInstanceOfSatisfying(Events.ProposalEvent.class,
                p -> assertThat(p.proposerShareBp()).isEqualTo(6000)));
    }

    @Test
    void aSplitChangeNeedsAnAgreedUnsettledExpenseAndANewSplit() {
        SharedExpenseEntity agreed = new SharedExpenseEntity(partnershipId, ana, 10_000, CategoryKey.HOME, null,
                LocalDate.now(), ana, NOW);
        agreed.moveTo(SharedExpenseStatus.ACTIVE, NOW);
        when(expenses.findByIdAndPartnershipId(agreed.getId(), partnershipId)).thenReturn(Optional.of(agreed));
        when(shares.findBySharedExpenseId(agreed.getId())).thenReturn(List.of(
                new ExpenseShareEntity(agreed.getId(), ana, 5000, 5000),
                new ExpenseShareEntity(agreed.getId(), mihai, 5000, 5000)));

        assertThatThrownBy(() -> service.proposeSplitChange(ana, "Ana", agreed.getId(), new SplitChangeRequestDto(5000)))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));

        service.proposeSplitChange(ana, "Ana", agreed.getId(), new SplitChangeRequestDto(7000));
        assertThat(savedProposals).singleElement().satisfies(p -> {
            assertThat(p.getKind()).isEqualTo(ProposalKind.CHANGE_SPLIT);
            assertThat(ProposalPayloads.sharesBp(p)).containsEntry(ana, 7000).containsEntry(mihai, 3000);
        });

        agreed.settle(UUID.randomUUID(), NOW);
        assertThatThrownBy(() -> service.proposeSplitChange(ana, "Ana", agreed.getId(), new SplitChangeRequestDto(8000)))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));
    }

    @Test
    void nothingChangesWhileASettleUpWaits() {
        SharedExpenseEntity agreed = new SharedExpenseEntity(partnershipId, ana, 10_000, CategoryKey.HOME, null,
                LocalDate.now(), ana, NOW);
        agreed.moveTo(SharedExpenseStatus.ACTIVE, NOW);
        when(expenses.findByIdAndPartnershipId(agreed.getId(), partnershipId)).thenReturn(Optional.of(agreed));
        when(proposals.findByPartnershipIdAndKindAndStatus(partnershipId, ProposalKind.SETTLE, ProposalStatus.PENDING))
                .thenReturn(List.of(new ProposalEntity(partnershipId, ProposalKind.SETTLE, null, Map.of(),
                        mihai, "Mihai", NOW)));

        assertThatThrownBy(() -> service.proposeDeletion(ana, "Ana", agreed.getId()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));
    }

    @Test
    void anUnknownCategoryIsRejected() {
        SharedExpenseRequestDto bad = new SharedExpenseRequestDto(100L, "luxury", null, LocalDate.now(), "me");
        assertThatThrownBy(() -> service.propose(ana, "Ana", bad))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void onlyAnAgreedExpenseCanBeProposedForRemovalAndOnlyOnceAtATime() {
        SharedExpenseEntity waiting = new SharedExpenseEntity(partnershipId, ana, 100, CategoryKey.FOOD, null,
                LocalDate.now(), ana, NOW);
        SharedExpenseEntity agreed = new SharedExpenseEntity(partnershipId, ana, 100, CategoryKey.FOOD, null,
                LocalDate.now(), ana, NOW);
        agreed.moveTo(SharedExpenseStatus.ACTIVE, NOW);
        when(expenses.findByIdAndPartnershipId(waiting.getId(), partnershipId)).thenReturn(Optional.of(waiting));
        when(expenses.findByIdAndPartnershipId(agreed.getId(), partnershipId)).thenReturn(Optional.of(agreed));

        assertThatThrownBy(() -> service.proposeDeletion(ana, "Ana", waiting.getId()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));

        service.proposeDeletion(ana, "Ana", agreed.getId());
        assertThat(savedProposals).singleElement().extracting(ProposalEntity::getKind)
                .isEqualTo(ProposalKind.DELETE_EXPENSE);

        when(proposals.existsBySharedExpenseIdAndStatus(agreed.getId(), ProposalStatus.PENDING)).thenReturn(true);
        assertThatThrownBy(() -> service.proposeDeletion(ana, "Ana", agreed.getId()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));
    }

    @Test
    void onlyThePayerCanDropADeclinedExpense() {
        SharedExpenseEntity declined = new SharedExpenseEntity(partnershipId, mihai, 100, CategoryKey.FOOD, null,
                LocalDate.now(), mihai, NOW);
        declined.moveTo(SharedExpenseStatus.DECLINED, NOW);
        when(expenses.findByIdAndPartnershipId(declined.getId(), partnershipId)).thenReturn(Optional.of(declined));

        assertThatThrownBy(() -> service.removeDeclined(ana, declined.getId()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));
        assertThat(declined.getStatus()).isEqualTo(SharedExpenseStatus.DECLINED);
    }

    @Test
    void withoutAPartnershipThereIsNothingToShare() {
        UUID stranger = UUID.randomUUID();
        when(partnerships.requireMembership(stranger))
                .thenThrow(new ResponseStatusException(HttpStatus.CONFLICT, "You are not sharing with anyone"));

        assertThatThrownBy(() -> service.list(stranger, null, null))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));
    }
}
