package com.personalfinance.sharing.service;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class FairSplitTest {

    @Test
    void eachPaysInProportionToIncomeRoundedToFivePercent() {
        // 6 000 and 4 000 a month: exactly 60 / 40
        assertThat(FairSplit.suggestBp(600_000L, 400_000L)).isEqualTo(6000);
        // 4 680 and 7 400: 38.7 % rounds to 40 %
        assertThat(FairSplit.suggestBp(468_000L, 740_000L)).isEqualTo(4000);
        assertThat(FairSplit.suggestBp(740_000L, 468_000L)).isEqualTo(6000);
    }

    @Test
    void bothSuggestionsAlwaysAddUpToTheWhole() {
        for (long mine = 100_000; mine <= 2_000_000; mine += 137_000) {
            int a = FairSplit.suggestBp(mine, 500_000L);
            int b = FairSplit.suggestBp(500_000L, mine);
            assertThat(a + b).as("mine=%d", mine).isEqualTo(10_000);
        }
    }

    @Test
    void withoutBothIncomesItSuggestsHalves() {
        assertThat(FairSplit.suggestBp(null, 500_000L)).isEqualTo(5000);
        assertThat(FairSplit.suggestBp(500_000L, 0L)).isEqualTo(5000);
        assertThat(FairSplit.knowsBoth(500_000L, null)).isFalse();
    }
}
