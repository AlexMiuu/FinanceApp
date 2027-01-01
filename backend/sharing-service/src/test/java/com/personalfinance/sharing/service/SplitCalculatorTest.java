package com.personalfinance.sharing.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;

class SplitCalculatorTest {

    private final UUID payer = UUID.randomUUID();
    private final UUID partner = UUID.randomUUID();

    private Map<UUID, Integer> split(int payerBp, int partnerBp) {
        Map<UUID, Integer> shares = new LinkedHashMap<>();
        shares.put(payer, payerBp);
        shares.put(partner, partnerBp);
        return shares;
    }

    @Test
    void halvesGiveThePayerTheOddBan() {
        // Given 45,01 lei split evenly
        // When
        Map<UUID, Long> amounts = SplitCalculator.amounts(4501, payer, split(5000, 5000));
        // Then the partner takes the rounded-down half and the payer the rest
        assertThat(amounts).containsEntry(partner, 2250L).containsEntry(payer, 2251L);
    }

    @Test
    void anyPercentageSumsToTheWholeAmount() {
        Map<UUID, Long> amounts = SplitCalculator.amounts(10_001, payer, split(6250, 3750));
        assertThat(amounts.get(partner)).isEqualTo(3750L);
        assertThat(amounts.get(payer)).isEqualTo(6251L);
        assertThat(amounts.values().stream().mapToLong(Long::longValue).sum()).isEqualTo(10_001L);
    }

    @Test
    void theExtremesAreAllowed() {
        assertThat(SplitCalculator.amounts(1000, payer, split(10_000, 0))).containsEntry(partner, 0L);
        assertThat(SplitCalculator.amounts(1000, payer, split(0, 10_000))).containsEntry(payer, 0L);
    }

    @Test
    void sharesThatDoNotAddUpAreRejected() {
        assertThatThrownBy(() -> SplitCalculator.amounts(1000, payer, split(6000, 3000)))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> SplitCalculator.amounts(1000, payer, split(11_000, -1000)))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void thePayerMustBeAMemberAndTheAmountPositive() {
        assertThatThrownBy(() -> SplitCalculator.amounts(1000, UUID.randomUUID(), split(5000, 5000)))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> SplitCalculator.amounts(0, payer, split(5000, 5000)))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void anEvenSplitAmongThreeGivesThePayerTheLeftoverPoint() {
        UUID third = UUID.randomUUID();
        Map<UUID, Integer> shares = SplitCalculator.even(payer, List.of(payer, partner, third));
        assertThat(shares).containsEntry(partner, 3333).containsEntry(third, 3333).containsEntry(payer, 3334);
    }
}
