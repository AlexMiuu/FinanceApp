package com.personalfinance.sharing.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.personalfinance.sharing.entity.PartnershipMemberEntity;
import com.personalfinance.sharing.events.Events;
import com.personalfinance.sharing.mapper.SharingMapper;
import com.personalfinance.sharing.repository.ExpenseShareRepository;
import com.personalfinance.sharing.repository.IncomeProjectionRepository;
import com.personalfinance.sharing.repository.InvitationRepository;
import com.personalfinance.sharing.repository.InviteCodeRepository;
import com.personalfinance.sharing.repository.ProposalRepository;
import com.personalfinance.sharing.repository.SharedExpenseRepository;
import com.personalfinance.sharing.repository.SharedGoalRepository;
import com.personalfinance.sharing.repository.GoalContributionRepository;

class PrivacyServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-28T10:00:00Z");

    private final UUID ana = UUID.randomUUID();
    private final UUID mihai = UUID.randomUUID();
    private final UUID partnershipId = UUID.randomUUID();

    private PartnershipService partnerships;
    private InviteCodeRepository codes;
    private InvitationRepository invitations;
    private IncomeProjectionRepository incomes;
    private List<Object> published;
    private PrivacyService service;

    @BeforeEach
    void setUp() {
        partnerships = mock(PartnershipService.class);
        codes = mock(InviteCodeRepository.class);
        invitations = mock(InvitationRepository.class);
        incomes = mock(IncomeProjectionRepository.class);
        published = new ArrayList<>();
        service = new PrivacyService(partnerships, codes, invitations, mock(SharedExpenseRepository.class),
                mock(ExpenseShareRepository.class), mock(ProposalRepository.class), incomes, mock(SharedGoalRepository.class),
                mock(GoalContributionRepository.class), new SharingMapper(),
                published::add, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    @Test
    void erasingAPartnerEndsThePartnershipForBothThenClearsTheirOwnRows() {
        // Given Ana shares with Mihai
        Membership membership = new Membership(partnershipId, ana, List.of(
                new PartnershipMemberEntity(partnershipId, ana, "Ana", NOW),
                new PartnershipMemberEntity(partnershipId, mihai, "Mihai", NOW)));
        when(partnerships.membershipOf(ana)).thenReturn(Optional.of(membership));
        UUID erasureRequestId = UUID.randomUUID();

        // When Ana's data is erased
        service.eraseUserData(erasureRequestId, ana);

        // Then everything shared goes (D5), with no name on the notice, and erasure is acknowledged
        verify(partnerships).end(membership, ana, null, PartnershipService.ENDED_ERASED);
        verify(invitations).deleteInvolving(ana);
        verify(codes).deleteById(ana);
        verify(incomes).deleteById(ana);
        assertThat(published).singleElement().isInstanceOfSatisfying(Events.ErasureCompleted.class, e -> {
            assertThat(e.service()).isEqualTo("sharing");
            assertThat(e.erasureRequestId()).isEqualTo(erasureRequestId);
        });
    }

    @Test
    void erasingSomeoneWhoSharesWithNobodyStillClearsTheirRows() {
        when(partnerships.membershipOf(ana)).thenReturn(Optional.empty());

        service.eraseUserData(UUID.randomUUID(), ana);

        verify(partnerships, never()).end(any(), any(), any(), anyString());
        verify(codes).deleteById(eq(ana));
        assertThat(published).hasSize(1);
    }
}
