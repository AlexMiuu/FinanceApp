package com.personalfinance.sharing.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;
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
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.personalfinance.sharing.entity.CategoryKey;
import com.personalfinance.sharing.entity.Decision;
import com.personalfinance.sharing.entity.ExpenseShareEntity;
import com.personalfinance.sharing.entity.PartnershipMemberEntity;
import com.personalfinance.sharing.entity.ProposalEntity;
import com.personalfinance.sharing.entity.ProposalKind;
import com.personalfinance.sharing.entity.ProposalResponseEntity;
import com.personalfinance.sharing.entity.ProposalStatus;
import com.personalfinance.sharing.entity.SharedExpenseEntity;
import com.personalfinance.sharing.entity.SharedExpenseStatus;
import com.personalfinance.sharing.events.Events;
import com.personalfinance.sharing.mapper.SharingMapper;
import com.personalfinance.sharing.repository.ExpenseShareRepository;
import com.personalfinance.sharing.repository.ProposalRepository;
import com.personalfinance.sharing.repository.ProposalResponseRepository;
import com.personalfinance.sharing.repository.SharedExpenseRepository;
import com.personalfinance.sharing.repository.SharedGoalRepository;

class ProposalServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-28T10:00:00Z");

    private final UUID partnershipId = UUID.randomUUID();
    private final UUID ana = UUID.randomUUID();
    private final UUID mihai = UUID.randomUUID();
    private final Clock clock = Clock.fixed(NOW, ZoneOffset.UTC);

    private PartnershipService partnerships;
    private ProposalRepository proposals;
    private ProposalResponseRepository responses;
    private SharedExpenseRepository expenses;
    private ExpenseShareRepository shares;
    private List<Object> published;
    private List<ExpenseShareEntity> savedShares;
    private List<ProposalResponseEntity> savedResponses;
    private SettlementService settlementService;
    private ProposalService service;

    @BeforeEach
    void setUp() {
        partnerships = mock(PartnershipService.class);
        proposals = mock(ProposalRepository.class);
        responses = mock(ProposalResponseRepository.class);
        expenses = mock(SharedExpenseRepository.class);
        shares = mock(ExpenseShareRepository.class);
        published = new ArrayList<>();
        savedShares = new ArrayList<>();
        savedResponses = new ArrayList<>();

        List<PartnershipMemberEntity> both = List.of(new PartnershipMemberEntity(partnershipId, ana, "Ana", NOW),
                new PartnershipMemberEntity(partnershipId, mihai, "Mihai", NOW));
        when(partnerships.requireMembership(ana)).thenReturn(new Membership(partnershipId, ana, both));
        when(partnerships.requireMembership(mihai)).thenReturn(new Membership(partnershipId, mihai, both));
        when(expenses.saveAndFlush(any())).thenAnswer(i -> i.getArgument(0));
        when(shares.save(any())).thenAnswer(i -> {
            savedShares.add(i.getArgument(0));
            return i.getArgument(0);
        });
        when(shares.findBySharedExpenseId(any())).thenAnswer(i -> List.copyOf(savedShares));
        when(responses.save(any())).thenAnswer(i -> {
            savedResponses.add(i.getArgument(0));
            return i.getArgument(0);
        });
        when(responses.findByProposalId(any())).thenAnswer(i -> List.copyOf(savedResponses));

        ExpenseChanges changes = new ExpenseChanges(expenses, shares, published::add, clock);
        settlementService = mock(SettlementService.class);
        service = new ProposalService(partnerships, proposals, responses, expenses, mock(SharedGoalRepository.class),
                shares, changes, settlementService,
                new ProposalAnnouncer(published::add, clock), new SharingMapper(), clock);
    }

    /** Ana paid 45,01 lei and proposed sharing it half and half. */
    private SharedExpenseEntity anasExpense() {
        SharedExpenseEntity expense = new SharedExpenseEntity(partnershipId, ana, 4501, CategoryKey.FOOD, "Groceries",
                LocalDate.of(2026, 12, 27), ana, NOW);
        when(expenses.findById(expense.getId())).thenReturn(Optional.of(expense));
        return expense;
    }

    private ProposalEntity proposal(ProposalKind kind, SharedExpenseEntity expense, UUID by) {
        Map<String, Object> payload = kind == ProposalKind.CREATE_EXPENSE
                ? Map.of("sharesBp", Map.of(ana.toString(), 5000, mihai.toString(), 5000))
                : Map.of();
        ProposalEntity proposal = new ProposalEntity(partnershipId, kind, expense.getId(), payload, by,
                by.equals(ana) ? "Ana" : "Mihai", NOW);
        when(proposals.findByIdAndPartnershipId(proposal.getId(), partnershipId)).thenReturn(Optional.of(proposal));
        return proposal;
    }

    private static HttpStatus statusOf(Throwable thrown) {
        return HttpStatus.valueOf(((ResponseStatusException) thrown).getStatusCode().value());
    }

    @Test
    void acceptingANewExpenseWritesTheSplitAndMakesItActive() {
        // Given Ana's proposal
        SharedExpenseEntity expense = anasExpense();
        ProposalEntity proposal = proposal(ProposalKind.CREATE_EXPENSE, expense, ana);

        // When Mihai accepts
        service.accept(mihai, "Mihai", proposal.getId());

        // Then it is agreed, with the odd ban on the payer, and both halves are announced
        assertThat(proposal.getStatus()).isEqualTo(ProposalStatus.ACCEPTED);
        assertThat(expense.getStatus()).isEqualTo(SharedExpenseStatus.ACTIVE);
        assertThat(savedShares).extracting(ExpenseShareEntity::getUserId, ExpenseShareEntity::getAmount)
                .containsExactlyInAnyOrder(tuple(ana, 2251L),
                        tuple(mihai, 2250L));
        assertThat(published).anySatisfy(e -> assertThat(e).isInstanceOfSatisfying(Events.ExpenseChanged.class,
                changed -> assertThat(changed.charges()).hasSize(2)));
        assertThat(published).anySatisfy(e -> assertThat(e).isInstanceOfSatisfying(Events.ProposalEvent.class,
                p -> {
                    assertThat(p.routingKey()).isEqualTo("sharing.proposal.accepted");
                    assertThat(p.recipients()).containsExactly(ana);
                }));
    }

    @Test
    void decliningANewExpenseLeavesItWithThePayer() {
        SharedExpenseEntity expense = anasExpense();
        ProposalEntity proposal = proposal(ProposalKind.CREATE_EXPENSE, expense, ana);

        service.decline(mihai, "Mihai", proposal.getId());

        assertThat(proposal.getStatus()).isEqualTo(ProposalStatus.DECLINED);
        assertThat(expense.getStatus()).isEqualTo(SharedExpenseStatus.DECLINED);
        assertThat(savedResponses).singleElement().extracting(ProposalResponseEntity::getDecision)
                .isEqualTo(Decision.DECLINED);
        assertThat(published).anySatisfy(e -> assertThat(e).isInstanceOfSatisfying(Events.ExpenseChanged.class,
                changed -> assertThat(changed.charges()).containsExactly(new Events.Charge(ana, 4501))));
    }

    @Test
    void acceptingARemovalDeletesTheExpenseAndDecliningKeepsIt() {
        SharedExpenseEntity removed = anasExpense();
        removed.moveTo(SharedExpenseStatus.ACTIVE, NOW);
        SharedExpenseEntity kept = anasExpense();
        kept.moveTo(SharedExpenseStatus.ACTIVE, NOW);

        service.accept(mihai, "Mihai", proposal(ProposalKind.DELETE_EXPENSE, removed, ana).getId());
        savedResponses.clear();
        service.decline(mihai, "Mihai", proposal(ProposalKind.DELETE_EXPENSE, kept, ana).getId());

        assertThat(removed.getStatus()).isEqualTo(SharedExpenseStatus.DELETED);
        assertThat(kept.getStatus()).isEqualTo(SharedExpenseStatus.ACTIVE);
    }

    @Test
    void acceptingASplitChangeRewritesTheShares() {
        SharedExpenseEntity expense = anasExpense();
        expense.moveTo(SharedExpenseStatus.ACTIVE, NOW);
        ProposalEntity proposal = new ProposalEntity(partnershipId, ProposalKind.CHANGE_SPLIT, expense.getId(),
                Map.of("sharesBp", Map.of(ana.toString(), 7000, mihai.toString(), 3000)), ana, "Ana", NOW);
        when(proposals.findByIdAndPartnershipId(proposal.getId(), partnershipId)).thenReturn(Optional.of(proposal));

        service.accept(mihai, "Mihai", proposal.getId());

        verify(shares).deleteBySharedExpenseId(expense.getId());
        assertThat(savedShares).extracting(ExpenseShareEntity::getUserId, ExpenseShareEntity::getAmount)
                .containsExactlyInAnyOrder(tuple(ana, 3151L), tuple(mihai, 1350L));
        assertThat(expense.getStatus()).isEqualTo(SharedExpenseStatus.ACTIVE);
    }

    @Test
    void acceptingASettleUpHandsItToTheSettlementService() {
        ProposalEntity proposal = new ProposalEntity(partnershipId, ProposalKind.SETTLE, null,
                Map.of("expenseIds", List.of(), "amount", 0, "fromUser", mihai.toString(), "toUser", ana.toString()),
                ana, "Ana", NOW);
        when(proposals.findByIdAndPartnershipId(proposal.getId(), partnershipId)).thenReturn(Optional.of(proposal));

        service.accept(mihai, "Mihai", proposal.getId());

        verify(settlementService).applyAccepted(proposal, NOW);
        assertThat(published).anySatisfy(e -> assertThat(e).isInstanceOfSatisfying(Events.ProposalEvent.class,
                p -> assertThat(p.settleTo()).isEqualTo(ana)));
    }

    @Test
    void nobodyAnswersTheirOwnProposal() {
        ProposalEntity proposal = proposal(ProposalKind.CREATE_EXPENSE, anasExpense(), ana);

        assertThatThrownBy(() -> service.accept(ana, "Ana", proposal.getId()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.FORBIDDEN));
        verify(responses, never()).save(any());
    }

    @Test
    void aDecidedProposalCannotBeAnsweredAgain() {
        ProposalEntity proposal = proposal(ProposalKind.CREATE_EXPENSE, anasExpense(), ana);
        proposal.decide(ProposalStatus.DECLINED, NOW);

        assertThatThrownBy(() -> service.accept(mihai, "Mihai", proposal.getId()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));
    }

    @Test
    void onlyTheProposerCanWithdrawAndWithdrawingANewExpenseRemovesIt() {
        SharedExpenseEntity expense = anasExpense();
        ProposalEntity proposal = proposal(ProposalKind.CREATE_EXPENSE, expense, ana);

        assertThatThrownBy(() -> service.withdraw(mihai, "Mihai", proposal.getId()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.FORBIDDEN));

        service.withdraw(ana, "Ana", proposal.getId());

        assertThat(proposal.getStatus()).isEqualTo(ProposalStatus.WITHDRAWN);
        assertThat(expense.getStatus()).isEqualTo(SharedExpenseStatus.DELETED);
        assertThat(published).anySatisfy(e -> assertThat(e).isInstanceOfSatisfying(Events.ProposalEvent.class,
                p -> assertThat(p.recipients()).containsExactly(mihai)));
    }
}
