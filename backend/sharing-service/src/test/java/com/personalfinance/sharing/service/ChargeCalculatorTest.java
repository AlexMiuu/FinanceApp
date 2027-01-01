package com.personalfinance.sharing.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.personalfinance.sharing.entity.CategoryKey;
import com.personalfinance.sharing.entity.ExpenseShareEntity;
import com.personalfinance.sharing.entity.SharedExpenseEntity;
import com.personalfinance.sharing.entity.SharedExpenseStatus;

class ChargeCalculatorTest {

    private final UUID payer = UUID.randomUUID();
    private final UUID partner = UUID.randomUUID();

    private SharedExpenseEntity expense(UUID createdBy, SharedExpenseStatus status) {
        SharedExpenseEntity expense = new SharedExpenseEntity(UUID.randomUUID(), payer, 10_000, CategoryKey.FOOD,
                null, LocalDate.of(2026, 12, 1), createdBy, Instant.now());
        expense.moveTo(status, Instant.now());
        return expense;
    }

    @Test
    void whileWaitingTheWholeAmountCountsAgainstAPayerWhoProposedIt() {
        assertThat(ChargeCalculator.charges(expense(payer, SharedExpenseStatus.PROPOSED), List.of()))
                .containsExactlyEntriesOf(Map.of(payer, 10_000L));
    }

    @Test
    void whileWaitingNothingCountsWhenThePartnerProposedItForThePayer() {
        assertThat(ChargeCalculator.charges(expense(partner, SharedExpenseStatus.PROPOSED), List.of())).isEmpty();
    }

    @Test
    void onceAgreedEachPersonCountsTheirShare() {
        SharedExpenseEntity active = expense(payer, SharedExpenseStatus.ACTIVE);
        List<ExpenseShareEntity> shares = List.of(new ExpenseShareEntity(active.getId(), payer, 6000, 6000),
                new ExpenseShareEntity(active.getId(), partner, 4000, 4000));
        assertThat(ChargeCalculator.charges(active, shares))
                .containsEntry(payer, 6000L).containsEntry(partner, 4000L);
    }

    @Test
    void declinedStaysWithThePayerOnlyIfTheyProposedIt() {
        assertThat(ChargeCalculator.charges(expense(payer, SharedExpenseStatus.DECLINED), List.of()))
                .containsEntry(payer, 10_000L);
        assertThat(ChargeCalculator.charges(expense(partner, SharedExpenseStatus.DECLINED), List.of())).isEmpty();
    }

    @Test
    void deletedCountsForNobody() {
        assertThat(ChargeCalculator.charges(expense(payer, SharedExpenseStatus.DELETED), List.of())).isEmpty();
    }
}
