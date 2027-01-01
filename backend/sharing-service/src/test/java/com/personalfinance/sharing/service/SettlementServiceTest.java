package com.personalfinance.sharing.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.personalfinance.sharing.dto.BalanceDto;
import com.personalfinance.sharing.entity.CategoryKey;
import com.personalfinance.sharing.entity.ExpenseShareEntity;
import com.personalfinance.sharing.entity.PartnershipMemberEntity;
import com.personalfinance.sharing.entity.ProposalEntity;
import com.personalfinance.sharing.entity.ProposalKind;
import com.personalfinance.sharing.entity.ProposalStatus;
import com.personalfinance.sharing.entity.SettlementEntity;
import com.personalfinance.sharing.entity.SharedExpenseEntity;
import com.personalfinance.sharing.entity.SharedExpenseStatus;
import com.personalfinance.sharing.events.Events;
import com.personalfinance.sharing.mapper.SharingMapper;
import com.personalfinance.sharing.repository.ExpenseShareRepository;
import com.personalfinance.sharing.repository.ProposalRepository;
import com.personalfinance.sharing.repository.SettlementRepository;
import com.personalfinance.sharing.repository.SharedExpenseRepository;

class SettlementServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-28T10:00:00Z");

    private final UUID partnershipId = UUID.randomUUID();
    private final UUID ana = UUID.randomUUID();
    private final UUID mihai = UUID.randomUUID();
    private final Clock clock = Clock.fixed(NOW, ZoneOffset.UTC);

    private SharedExpenseRepository expenses;
    private ExpenseShareRepository shares;
    private ProposalRepository proposals;
    private SettlementRepository settlements;
    private List<Object> published;
    private List<ProposalEntity> savedProposals;
    private SettlementService service;
    private SharedExpenseEntity groceries;

    @BeforeEach
    void setUp() {
        PartnershipService partnerships = mock(PartnershipService.class);
        expenses = mock(SharedExpenseRepository.class);
        shares = mock(ExpenseShareRepository.class);
        proposals = mock(ProposalRepository.class);
        settlements = mock(SettlementRepository.class);
        published = new ArrayList<>();
        savedProposals = new ArrayList<>();
        List<PartnershipMemberEntity> both = List.of(new PartnershipMemberEntity(partnershipId, ana, "Ana", NOW),
                new PartnershipMemberEntity(partnershipId, mihai, "Mihai", NOW));
        when(partnerships.requireMembership(ana)).thenReturn(new Membership(partnershipId, ana, both));
        when(partnerships.requireMembership(mihai)).thenReturn(new Membership(partnershipId, mihai, both));
        when(proposals.save(any())).thenAnswer(i -> {
            savedProposals.add(i.getArgument(0));
            return i.getArgument(0);
        });
        when(settlements.save(any())).thenAnswer(i -> i.getArgument(0));

        // Ana paid 90 lei, split in half: Mihai owes her 45
        groceries = new SharedExpenseEntity(partnershipId, ana, 9_000, CategoryKey.FOOD, null, LocalDate.now(), ana, NOW);
        groceries.moveTo(SharedExpenseStatus.ACTIVE, NOW);
        when(expenses.findOpen(partnershipId)).thenReturn(List.of(groceries));
        when(shares.findBySharedExpenseIdIn(anyCollection())).thenReturn(List.of(
                new ExpenseShareEntity(groceries.getId(), ana, 5000, 4_500),
                new ExpenseShareEntity(groceries.getId(), mihai, 5000, 4_500)));

        service = new SettlementService(partnerships, expenses, shares, proposals, settlements,
                new ProposalAnnouncer(published::add, clock), new SharingMapper(), clock);
    }

    private static HttpStatus statusOf(Throwable thrown) {
        return HttpStatus.valueOf(((ResponseStatusException) thrown).getStatusCode().value());
    }

    @Test
    void theBalanceIsSignedFromEachSide() {
        assertThat(((BalanceDto) service.balance(ana).getBody()).owedToMe()).isEqualTo(4_500L);
        assertThat(((BalanceDto) service.balance(mihai).getBody()).owedToMe()).isEqualTo(-4_500L);
    }

    @Test
    void proposingASettleUpSaysWhoPaysWhomAndCoversTheOpenExpenses() {
        // When Mihai, who owes, proposes settling
        service.propose(mihai, "Mihai");

        // Then the proposal says Mihai pays Ana 45 lei for exactly the open expense
        ProposalEntity proposal = savedProposals.get(0);
        assertThat(proposal.getKind()).isEqualTo(ProposalKind.SETTLE);
        assertThat(ProposalPayloads.expenseIds(proposal)).containsExactly(groceries.getId());
        assertThat(proposal.getPayload()).containsEntry("amount", 4_500L)
                .containsEntry("fromUser", mihai.toString()).containsEntry("toUser", ana.toString());
        assertThat(published).singleElement().isInstanceOfSatisfying(Events.ProposalEvent.class, e -> {
            assertThat(e.amount()).isEqualTo(4_500L);
            assertThat(e.recipients()).containsExactly(ana);
        });
    }

    @Test
    void thereMustBeSomethingToSettleAndOnlyOneAskAtATime() {
        when(expenses.findOpen(partnershipId)).thenReturn(List.of());
        assertThatThrownBy(() -> service.propose(ana, "Ana"))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));

        when(expenses.findOpen(partnershipId)).thenReturn(List.of(groceries));
        when(proposals.findByPartnershipIdAndKindAndStatus(partnershipId, ProposalKind.SETTLE, ProposalStatus.PENDING))
                .thenReturn(List.of(new ProposalEntity(partnershipId, ProposalKind.SETTLE, null, Map.of(),
                        mihai, "Mihai", NOW)));
        assertThatThrownBy(() -> service.propose(ana, "Ana"))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));
    }

    @Test
    void openQuestionsAboutTheExpensesComeFirst() {
        when(proposals.findBySharedExpenseIdInAndStatus(anyCollection(), any()))
                .thenReturn(List.of(new ProposalEntity(partnershipId, ProposalKind.DELETE_EXPENSE, groceries.getId(),
                        Map.of(), ana, "Ana", NOW)));
        assertThatThrownBy(() -> service.propose(ana, "Ana"))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));
    }

    @Test
    void onceAgreedTheCoveredExpensesAreSettled() {
        service.propose(mihai, "Mihai");
        ProposalEntity proposal = savedProposals.get(0);
        when(expenses.findAllById(anyCollection())).thenReturn(List.of(groceries));

        SettlementEntity settlement = service.applyAccepted(proposal, NOW);

        assertThat(settlement.getAmount()).isEqualTo(4_500L);
        assertThat(settlement.getFromUser()).isEqualTo(mihai);
        assertThat(groceries.isSettled()).isTrue();
        assertThat(groceries.isOpen()).isFalse();
    }
}
