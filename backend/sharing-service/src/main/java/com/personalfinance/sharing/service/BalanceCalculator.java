package com.personalfinance.sharing.service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.personalfinance.sharing.entity.ExpenseShareEntity;
import com.personalfinance.sharing.entity.SharedExpenseEntity;

/**
 * Who owes whom over the open (agreed, unsettled) expenses. Each member's net is what they paid
 * minus their agreed share of everything: positive means the others owe them. Nets always sum to
 * zero. With two people the positive one is the amount to settle; groups need a transfer plan.
 */
public final class BalanceCalculator {

    private BalanceCalculator() {
    }

    public static Map<UUID, Long> nets(List<SharedExpenseEntity> open, Map<UUID, List<ExpenseShareEntity>> shares) {
        Map<UUID, Long> nets = new HashMap<>();
        for (SharedExpenseEntity expense : open) {
            nets.merge(expense.getPaidBy(), expense.getAmount(), Long::sum);
            for (ExpenseShareEntity share : shares.getOrDefault(expense.getId(), List.of())) {
                nets.merge(share.getUserId(), -share.getAmount(), Long::sum);
            }
        }
        return nets;
    }
}
