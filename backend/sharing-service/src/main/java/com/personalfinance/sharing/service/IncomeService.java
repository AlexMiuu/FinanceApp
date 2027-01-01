package com.personalfinance.sharing.service;

import java.util.Optional;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.personalfinance.sharing.dto.IncomeDto;
import com.personalfinance.sharing.dto.IncomesDto;
import com.personalfinance.sharing.dto.PersonDto;
import com.personalfinance.sharing.dto.SplitSuggestionDto;
import com.personalfinance.sharing.entity.IncomeProjectionEntity;
import com.personalfinance.sharing.entity.PartnershipMemberEntity;
import com.personalfinance.sharing.events.Events;
import com.personalfinance.sharing.repository.IncomeProjectionRepository;
import com.personalfinance.sharing.repository.PartnershipMemberRepository;

import lombok.RequiredArgsConstructor;

/**
 * Partner income (D6) and the fair split built on it (D7). Income is kept only for people in a
 * partnership: user-service announces both people's income when an invitation is accepted, so
 * the figures are there from the first day, and they are deleted when the partnership ends.
 */
@Service
@RequiredArgsConstructor
public class IncomeService {

    private final PartnershipService partnerships;
    private final PartnershipMemberRepository members;
    private final IncomeProjectionRepository incomes;

    @Transactional
    public void apply(Events.IncomeUpdated event) {
        if (event == null || event.userId() == null || event.occurredAt() == null || event.monthlyIncome() < 0) {
            return;
        }
        if (members.findByUserId(event.userId()).isEmpty()) {
            return;
        }
        incomes.findById(event.userId()).ifPresentOrElse(
                held -> held.replaceIfNewer(event.monthlyIncome(), event.occurredAt()),
                () -> incomes.save(new IncomeProjectionEntity(event.userId(), event.monthlyIncome(),
                        event.occurredAt())));
    }

    @Transactional(readOnly = true)
    public ResponseEntity<?> incomes(UUID userId) {
        Membership membership = partnerships.requireMembership(userId);
        PartnershipMemberEntity partner = membership.partner();
        return ResponseEntity.ok(new IncomesDto(incomeOf(userId),
                new PersonDto(partner.getUserId(), partner.getDisplayName()), incomeOf(partner.getUserId())));
    }

    @Transactional(readOnly = true)
    public ResponseEntity<?> suggestion(UUID userId) {
        Membership membership = partnerships.requireMembership(userId);
        Long mine = monthlyIncome(userId).orElse(null);
        Long theirs = monthlyIncome(membership.partner().getUserId()).orElse(null);
        int myShare = FairSplit.suggestBp(mine, theirs);
        return ResponseEntity.ok(new SplitSuggestionDto(myShare, SplitCalculator.WHOLE_BP - myShare,
                FairSplit.knowsBoth(mine, theirs) ? "INCOME" : "EQUAL"));
    }

    private Optional<Long> monthlyIncome(UUID userId) {
        return incomes.findById(userId).map(IncomeProjectionEntity::getMonthlyIncome);
    }

    private IncomeDto incomeOf(UUID userId) {
        return incomes.findById(userId)
                .map(i -> new IncomeDto(i.getMonthlyIncome(), i.getUpdatedAt()))
                .orElse(new IncomeDto(null, null));
    }
}
