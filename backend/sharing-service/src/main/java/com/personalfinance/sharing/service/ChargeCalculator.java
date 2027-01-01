package com.personalfinance.sharing.service;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import com.personalfinance.sharing.entity.ExpenseShareEntity;
import com.personalfinance.sharing.entity.SharedExpenseEntity;

/**
 * What a shared expense counts against each person's own day (docs/shared-design.md D4):
 * <ul>
 * <li>proposed by the payer: the whole amount against the payer until the partner answers —
 * the money has already left their account;</li>
 * <li>proposed by the partner on the payer's behalf: nothing until the payer agrees;</li>
 * <li>active: each member's agreed share;</li>
 * <li>declined: stays with the payer as their own spending if they proposed it;</li>
 * <li>deleted: nothing.</li>
 * </ul>
 */
public final class ChargeCalculator {

    private ChargeCalculator() {
    }

    public static Map<UUID, Long> charges(SharedExpenseEntity expense, List<ExpenseShareEntity> shares) {
        return switch (expense.getStatus()) {
            case PROPOSED, DECLINED -> expense.proposedByPayer()
                    ? Map.of(expense.getPaidBy(), expense.getAmount())
                    : Map.of();
            case ACTIVE -> shares.stream()
                    .collect(Collectors.toUnmodifiableMap(
                            ExpenseShareEntity::getUserId, ExpenseShareEntity::getAmount));
            case DELETED -> Map.of();
        };
    }
}
