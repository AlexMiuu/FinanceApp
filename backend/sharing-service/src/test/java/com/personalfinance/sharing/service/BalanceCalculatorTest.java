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

class BalanceCalculatorTest {

    private final UUID ana = UUID.randomUUID();
    private final UUID mihai = UUID.randomUUID();

    private SharedExpenseEntity paidBy(UUID payer, long amount) {
        return new SharedExpenseEntity(UUID.randomUUID(), payer, amount, CategoryKey.FOOD, null, LocalDate.now(),
                payer, Instant.now());
    }

    @Test
    void netIsWhatYouPaidMinusYourShareAndTheNetsCancelOut() {
        // Ana paid 320 split 50/50; Mihai paid 410 split 60/40 (Mihai 60); Ana paid 180 split 50/50
        SharedExpenseEntity groceries = paidBy(ana, 32_000);
        SharedExpenseEntity internet = paidBy(mihai, 41_000);
        SharedExpenseEntity dinner = paidBy(ana, 18_000);
        Map<UUID, List<ExpenseShareEntity>> shares = Map.of(
                groceries.getId(), List.of(new ExpenseShareEntity(groceries.getId(), ana, 5000, 16_000),
                        new ExpenseShareEntity(groceries.getId(), mihai, 5000, 16_000)),
                internet.getId(), List.of(new ExpenseShareEntity(internet.getId(), mihai, 6000, 24_600),
                        new ExpenseShareEntity(internet.getId(), ana, 4000, 16_400)),
                dinner.getId(), List.of(new ExpenseShareEntity(dinner.getId(), ana, 5000, 9_000),
                        new ExpenseShareEntity(dinner.getId(), mihai, 5000, 9_000)));

        Map<UUID, Long> nets = BalanceCalculator.nets(List.of(groceries, internet, dinner), shares);

        // Ana paid 500 and owes 160 + 164 + 90 = 414: Mihai owes her 86
        assertThat(nets.get(ana)).isEqualTo(8_600L);
        assertThat(nets.get(mihai)).isEqualTo(-8_600L);
    }

    @Test
    void nothingOpenMeansNobodyOwesAnything() {
        assertThat(BalanceCalculator.nets(List.of(), Map.of())).isEmpty();
    }
}
