package com.personalfinance.sharing.service;

import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.personalfinance.sharing.entity.ContributionKind;
import com.personalfinance.sharing.entity.GoalContributionEntity;

/**
 * The arithmetic of the contribution log. Entries are never edited: a deposit adds, a withdrawal
 * subtracts, and a reversal undoes exactly the entry it points at.
 */
public final class ContributionMath {

    private ContributionMath() {
    }

    /** What each entry did to the goal, keyed by entry id. Needs the reversed entries in {@code all}. */
    public static Map<UUID, Long> signedAmounts(List<GoalContributionEntity> all) {
        Map<UUID, GoalContributionEntity> byId = all.stream()
                .collect(Collectors.toMap(GoalContributionEntity::getId, Function.identity()));
        Map<UUID, Long> signed = new HashMap<>();
        for (GoalContributionEntity entry : all) {
            signed.put(entry.getId(), signedOf(entry, byId));
        }
        return signed;
    }

    private static long signedOf(GoalContributionEntity entry, Map<UUID, GoalContributionEntity> byId) {
        return switch (entry.getKind()) {
            case DEPOSIT -> entry.getAmount();
            case WITHDRAWAL -> -entry.getAmount();
            case REVERSAL -> {
                GoalContributionEntity original = byId.get(entry.getReversesId());
                yield original == null ? 0 : -signedOf(original, byId);
            }
        };
    }

    /** Each person's net contribution: in minus out, reversals applied. */
    public static Map<UUID, Long> netsByPerson(List<GoalContributionEntity> all) {
        Map<UUID, Long> signed = signedAmounts(all);
        Map<UUID, Long> nets = new HashMap<>();
        all.forEach(entry -> nets.merge(entry.getUserId(), signed.get(entry.getId()), Long::sum));
        return nets;
    }

    public static Set<UUID> reversedIds(List<GoalContributionEntity> all) {
        Set<UUID> reversed = new HashSet<>();
        all.stream().filter(e -> e.getKind() == ContributionKind.REVERSAL).forEach(e -> reversed.add(e.getReversesId()));
        return reversed;
    }
}
