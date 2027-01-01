package com.personalfinance.sharing.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.personalfinance.sharing.entity.ContributionKind;
import com.personalfinance.sharing.entity.GoalContributionEntity;

class ContributionMathTest {

    private final UUID goal = UUID.randomUUID();
    private final UUID partnership = UUID.randomUUID();
    private final UUID ana = UUID.randomUUID();
    private final UUID mihai = UUID.randomUUID();

    private GoalContributionEntity entry(UUID who, ContributionKind kind, long amount, UUID reverses) {
        return new GoalContributionEntity(goal, partnership, who, kind, amount, reverses, null, Instant.now());
    }

    @Test
    void depositsAddWithdrawalsSubtractAndReversalsUndoExactlyTheirEntry() {
        GoalContributionEntity in = entry(ana, ContributionKind.DEPOSIT, 50_000, null);
        GoalContributionEntity out = entry(ana, ContributionKind.WITHDRAWAL, 10_000, null);
        GoalContributionEntity undoOut = entry(ana, ContributionKind.REVERSAL, 10_000, out.getId());
        GoalContributionEntity mihaiIn = entry(mihai, ContributionKind.DEPOSIT, 30_000, null);
        List<GoalContributionEntity> log = List.of(in, out, undoOut, mihaiIn);

        assertThat(ContributionMath.signedAmounts(log))
                .containsEntry(in.getId(), 50_000L)
                .containsEntry(out.getId(), -10_000L)
                .containsEntry(undoOut.getId(), 10_000L);
        assertThat(ContributionMath.netsByPerson(log)).containsEntry(ana, 50_000L).containsEntry(mihai, 30_000L);
        assertThat(ContributionMath.reversedIds(log)).containsExactly(out.getId());
    }

    @Test
    void anEmptyLogHasNothingInIt() {
        assertThat(ContributionMath.netsByPerson(List.of())).isEmpty();
    }
}
