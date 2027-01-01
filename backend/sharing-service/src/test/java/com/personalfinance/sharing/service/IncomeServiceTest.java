package com.personalfinance.sharing.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.personalfinance.sharing.dto.IncomesDto;
import com.personalfinance.sharing.dto.SplitSuggestionDto;
import com.personalfinance.sharing.entity.IncomeProjectionEntity;
import com.personalfinance.sharing.entity.PartnershipMemberEntity;
import com.personalfinance.sharing.events.Events;
import com.personalfinance.sharing.repository.IncomeProjectionRepository;
import com.personalfinance.sharing.repository.PartnershipMemberRepository;

class IncomeServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-28T10:00:00Z");

    private final UUID partnershipId = UUID.randomUUID();
    private final UUID ana = UUID.randomUUID();
    private final UUID mihai = UUID.randomUUID();

    private PartnershipMemberRepository members;
    private IncomeProjectionRepository incomes;
    private IncomeService service;

    @BeforeEach
    void setUp() {
        PartnershipService partnerships = mock(PartnershipService.class);
        members = mock(PartnershipMemberRepository.class);
        incomes = mock(IncomeProjectionRepository.class);
        List<PartnershipMemberEntity> both = List.of(new PartnershipMemberEntity(partnershipId, ana, "Ana", NOW),
                new PartnershipMemberEntity(partnershipId, mihai, "Mihai", NOW));
        when(partnerships.requireMembership(ana)).thenReturn(new Membership(partnershipId, ana, both));
        when(members.findByUserId(ana)).thenReturn(Optional.of(both.get(0)));
        service = new IncomeService(partnerships, members, incomes);
    }

    @Test
    void incomeIsKeptOnlyForPeopleWhoShare() {
        UUID stranger = UUID.randomUUID();

        service.apply(new Events.IncomeUpdated(stranger, 500_000L, NOW));
        service.apply(new Events.IncomeUpdated(ana, 468_000L, NOW));

        verify(incomes).save(any(IncomeProjectionEntity.class));
        verify(incomes, never()).findById(stranger);
    }

    @Test
    void anOlderFigureArrivingLateDoesNotReplaceANewerOne() {
        IncomeProjectionEntity held = new IncomeProjectionEntity(ana, 468_000L, NOW);
        when(incomes.findById(ana)).thenReturn(Optional.of(held));

        service.apply(new Events.IncomeUpdated(ana, 100_000L, NOW.minusSeconds(60)));

        assertThat(held.getMonthlyIncome()).isEqualTo(468_000L);
    }

    @Test
    void partnersSeeEachOthersMonthlyTotalAndASuggestionBuiltOnIt() {
        when(incomes.findById(ana)).thenReturn(Optional.of(new IncomeProjectionEntity(ana, 468_000L, NOW)));
        when(incomes.findById(mihai)).thenReturn(Optional.of(new IncomeProjectionEntity(mihai, 740_000L, NOW)));

        IncomesDto seen = (IncomesDto) service.incomes(ana).getBody();
        SplitSuggestionDto suggestion = (SplitSuggestionDto) service.suggestion(ana).getBody();

        assertThat(seen.partner().name()).isEqualTo("Mihai");
        assertThat(seen.partnerIncome().monthlyIncome()).isEqualTo(740_000L);
        assertThat(suggestion).isEqualTo(new SplitSuggestionDto(4000, 6000, "INCOME"));
    }

    @Test
    void withoutThePartnersIncomeTheSuggestionIsHalves() {
        when(incomes.findById(ana)).thenReturn(Optional.of(new IncomeProjectionEntity(ana, 468_000L, NOW)));
        when(incomes.findById(mihai)).thenReturn(Optional.empty());

        assertThat(service.suggestion(ana).getBody()).isEqualTo(new SplitSuggestionDto(5000, 5000, "EQUAL"));
        assertThat(((IncomesDto) service.incomes(ana).getBody()).partnerIncome().monthlyIncome()).isNull();
    }
}
