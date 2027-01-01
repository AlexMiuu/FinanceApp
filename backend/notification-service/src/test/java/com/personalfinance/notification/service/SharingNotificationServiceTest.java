package com.personalfinance.notification.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import com.personalfinance.notification.entity.NotificationEntity;
import com.personalfinance.notification.events.Events;
import com.personalfinance.notification.mapper.NotificationMapper;
import com.personalfinance.notification.repository.NotificationRepository;

class SharingNotificationServiceTest {

    private final UUID ana = UUID.randomUUID();
    private final UUID mihai = UUID.randomUUID();
    private final UUID partnershipId = UUID.randomUUID();

    private NotificationRepository notifications;
    private SimpMessagingTemplate messaging;
    private List<NotificationEntity> saved;
    private SharingNotificationService service;

    @BeforeEach
    void setUp() {
        notifications = mock(NotificationRepository.class);
        messaging = mock(SimpMessagingTemplate.class);
        saved = new ArrayList<>();
        when(notifications.save(any())).thenAnswer(i -> {
            saved.add(i.getArgument(0));
            return i.getArgument(0);
        });
        service = new SharingNotificationService(notifications, new NotificationMapper(), messaging);
    }

    private Events.SharingEvent event(String kind, Long amount, String note, String reason, List<UUID> recipients) {
        return new Events.SharingEvent(null, UUID.randomUUID(), partnershipId, kind, ana, "Ana", recipients,
                UUID.randomUUID(), amount, note, null, null, null, ana, "Ana", reason, null, null, null, null, Instant.now());
    }

    @Test
    void aNewSharedExpenseTellsThePartnerWhatAndHowMuch() {
        service.record("sharing.proposal.created", event("CREATE_EXPENSE", 4550L, "Groceries", null, List.of(mihai)));

        assertThat(saved).singleElement().satisfies(n -> {
            assertThat(n.getUserId()).isEqualTo(mihai);
            assertThat(n.getTitle()).isEqualTo("New shared expense");
            assertThat(n.getBody()).isEqualTo("Ana added 45,50 lei · Groceries. Your part is 50%. Accept or decline it.");
            assertThat(n.getData()).containsEntry("partnershipId", partnershipId.toString())
                    .containsEntry("actorId", ana.toString());
        });
        verify(messaging).convertAndSendToUser(eq(mihai.toString()), eq("/queue/notifications"), any());
    }

    @Test
    void copyHasNoExclamationMarksAndGroupsThousands() {
        assertThat(SharingNotificationService.formatLei(123_456_00L)).isEqualTo("123 456");
        for (String key : List.of("sharing.invitation.created", "sharing.invitation.accepted",
                "sharing.invitation.declined", "sharing.proposal.created", "sharing.proposal.accepted",
                "sharing.proposal.declined", "sharing.proposal.withdrawn", "sharing.partnership.ended")) {
            SharingNotificationService.Message message = SharingNotificationService.messageFor(key,
                    event("DELETE_EXPENSE", 100L, null, "LEFT", List.of(mihai)));
            assertThat(message).as(key).isNotNull();
            assertThat(message.title() + message.body()).as(key).doesNotContain("!");
        }
    }

    @Test
    void aSplitAndASettleUpAreToldFromTheReadersSide() {
        Events.SharingEvent split = new Events.SharingEvent(null, UUID.randomUUID(), partnershipId, "CHANGE_SPLIT",
                ana, "Ana", List.of(mihai), UUID.randomUUID(), 10_000L, "Rent", 6000, null, null, null, null, null, null, null, null, null,
                Instant.now());
        assertThat(SharingNotificationService.messageFor("sharing.proposal.created", split, mihai).body())
                .isEqualTo("Ana proposes a new split for 100 lei · Rent. Your part would be 40%.");

        Events.SharingEvent settle = new Events.SharingEvent(null, UUID.randomUUID(), partnershipId, "SETTLE", ana,
                "Ana", List.of(mihai), null, 4500L, null, null, mihai, ana, null, null, null, null, null, null, null, Instant.now());
        assertThat(SharingNotificationService.messageFor("sharing.proposal.created", settle, mihai).body())
                .isEqualTo("Ana wants to settle up. You pay 45 lei.");
        assertThat(SharingNotificationService.messageFor("sharing.proposal.accepted", settle, ana).body())
                .isEqualTo("Ana agreed. You get 45 lei.");
    }

    @Test
    void goalsAndContributionsReadPlainly() {
        Events.SharingEvent goal = new Events.SharingEvent(null, UUID.randomUUID(), partnershipId, "CREATE_GOAL", ana,
                "Ana", List.of(mihai), null, 300_000L, "Seaside", null, null, null, null, null, null, UUID.randomUUID(),
                null, null, null, Instant.now());
        assertThat(SharingNotificationService.messageFor("sharing.proposal.created", goal, mihai).body())
                .isEqualTo("Ana wants to save for Seaside together, 3\u00a0000 lei. Accept or decline it.");

        Events.SharingEvent deposit = new Events.SharingEvent(null, null, partnershipId, "DEPOSIT", ana, "Ana",
                List.of(mihai), null, 20_000L, null, null, null, null, null, null, null, UUID.randomUUID(), "Seaside",
                UUID.randomUUID(), null, Instant.now());
        assertThat(SharingNotificationService.messageFor("sharing.contribution.created", deposit, mihai).body())
                .isEqualTo("Ana put 200 lei into Seaside.");

        Events.SharingEvent reversal = new Events.SharingEvent(null, null, partnershipId, "REVERSAL", ana, "Ana",
                List.of(mihai), null, 20_000L, null, null, null, null, null, null, null, UUID.randomUUID(), "Seaside",
                UUID.randomUUID(), "DEPOSIT", Instant.now());
        assertThat(SharingNotificationService.messageFor("sharing.contribution.created", reversal, mihai).body())
                .isEqualTo("Ana reversed putting in 200 lei for Seaside.");
    }

    @Test
    void theEndOfAPartnershipDeletesItsNotificationsBeforeSayingSo() {
        service.record("sharing.partnership.ended", event(null, null, null, "ERASED", List.of(mihai)));

        InOrder order = inOrder(notifications);
        order.verify(notifications).deleteSharingNotificationsForPartnership(partnershipId.toString());
        order.verify(notifications).save(any());
        assertThat(saved).singleElement().extracting(NotificationEntity::getBody).asString()
                .startsWith("Your partner deleted their data");
    }

    @Test
    void unknownKeysAndMissingRecipientsRecordNothing() {
        service.record("sharing.expense.changed", event(null, 1L, null, null, List.of(mihai)));
        service.record("sharing.proposal.created", event("CREATE_EXPENSE", 1L, null, null, null));

        verify(notifications, never()).save(any());
        verify(notifications, never()).deleteSharingNotificationsForPartnership(anyString());
    }
}
