package com.personalfinance.sharing.service;

import java.time.Clock;
import java.util.List;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

import com.personalfinance.sharing.entity.SharedExpenseEntity;
import com.personalfinance.sharing.events.Events;
import com.personalfinance.sharing.repository.ExpenseShareRepository;
import com.personalfinance.sharing.repository.SharedExpenseRepository;

import lombok.RequiredArgsConstructor;

/**
 * Announces the current picture of a shared expense after every change, so the services that
 * count each person's day (expense-service first) can replace what they hold for it.
 */
@Component
@RequiredArgsConstructor
public class ExpenseChanges {

    private final SharedExpenseRepository expenses;
    private final ExpenseShareRepository shares;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    public void announce(SharedExpenseEntity expense) {
        // Flushed first so the version carried by the event is the one that was written.
        expenses.saveAndFlush(expense);
        List<Events.Charge> charges = ChargeCalculator
                .charges(expense, shares.findBySharedExpenseId(expense.getId()))
                .entrySet().stream()
                .map(charge -> new Events.Charge(charge.getKey(), charge.getValue()))
                .toList();
        events.publishEvent(new Events.ExpenseChanged(expense.getId(), expense.getPartnershipId(),
                expense.getStatus().name(), expense.getOccurredOn(), expense.getCategoryKey(), expense.getNote(),
                charges, expense.getVersion(), clock.instant()));
    }
}
