package com.personalfinance.expense.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.personalfinance.expense.entity.SharedChargeEntity;
import com.personalfinance.expense.entity.SharedExpenseVersionEntity;
import com.personalfinance.expense.events.Events;
import com.personalfinance.expense.repository.SharedChargeRepository;
import com.personalfinance.expense.repository.SharedExpenseVersionRepository;

class SharedChargeServiceTest {

    private final UUID expenseId = UUID.randomUUID();
    private final UUID partnershipId = UUID.randomUUID();
    private final UUID ana = UUID.randomUUID();
    private final UUID mihai = UUID.randomUUID();

    private SharedChargeRepository charges;
    private SharedExpenseVersionRepository versions;
    private SharedChargeService service;
    private List<SharedChargeEntity> saved;

    @BeforeEach
    void setUp() {
        charges = mock(SharedChargeRepository.class);
        versions = mock(SharedExpenseVersionRepository.class);
        saved = new ArrayList<>();
        when(charges.save(any())).thenAnswer(invocation -> {
            saved.add(invocation.getArgument(0));
            return invocation.getArgument(0);
        });
        service = new SharedChargeService(charges, versions);
    }

    private Events.SharedExpenseChanged event(int version, String status, List<Events.SharedCharge> parts) {
        return new Events.SharedExpenseChanged(expenseId, partnershipId, status, LocalDate.of(2026, 12, 1), "food",
                "Groceries", parts, version, Instant.now());
    }

    @Test
    void aNewExpenseReplacesWhatWasHeldWithEachPersonsPart() {
        // Given nothing seen yet for this expense
        when(versions.findById(expenseId)).thenReturn(Optional.empty());

        // When it becomes active at 60/40
        service.apply(event(2, "ACTIVE",
                List.of(new Events.SharedCharge(ana, 6000), new Events.SharedCharge(mihai, 4000))));

        // Then the old rows go and each person gets their part
        verify(charges).deleteBySharedExpenseId(expenseId);
        assertThat(saved).extracting(SharedChargeEntity::getUserId, SharedChargeEntity::getAmount)
                .containsExactlyInAnyOrder(tuple(ana, 6000L),
                        tuple(mihai, 4000L));
        verify(versions).save(any(SharedExpenseVersionEntity.class));
    }

    @Test
    void anOlderPictureArrivingLateChangesNothing() {
        // Given version 3 already applied (say, the expense was deleted)
        when(versions.findById(expenseId))
                .thenReturn(Optional.of(new SharedExpenseVersionEntity(expenseId, partnershipId, 3)));

        // When version 1 (proposed) shows up late
        service.apply(event(1, "PROPOSED", List.of(new Events.SharedCharge(ana, 10000))));

        // Then it is ignored
        verify(charges, never()).deleteBySharedExpenseId(any());
        assertThat(saved).isEmpty();
    }

    @Test
    void aDeletedExpenseLeavesNoCharges() {
        when(versions.findById(expenseId))
                .thenReturn(Optional.of(new SharedExpenseVersionEntity(expenseId, partnershipId, 1)));

        service.apply(event(2, "DELETED", List.of()));

        verify(charges).deleteBySharedExpenseId(expenseId);
        assertThat(saved).isEmpty();
    }

    @Test
    void incompleteEventsAreIgnored() {
        service.apply(null);
        service.apply(new Events.SharedExpenseChanged(null, partnershipId, "ACTIVE", LocalDate.now(), "food", null,
                List.of(), 1, Instant.now()));

        verify(versions, never()).findById(any());
    }

    @Test
    void theEndOfAPartnershipRemovesBothPeoplesCopies() {
        service.endPartnership(partnershipId);

        verify(charges).deleteByPartnershipId(partnershipId);
        verify(versions).deleteByPartnershipId(partnershipId);
    }
}
