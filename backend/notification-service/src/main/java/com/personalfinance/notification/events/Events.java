package com.personalfinance.notification.events;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Domain events published to the pf.events exchange (DESIGN.md event catalog).
 */
public final class Events {

    private Events() {
    }

    public sealed interface DomainEvent permits ErasureCompleted {
        String routingKey();
    }

    public record ErasureCompleted(UUID erasureRequestId, UUID userId, String service, Instant occurredAt)
            implements DomainEvent {

        @Override
        public String routingKey() {
            return "user.erasure.completed";
        }
    }

    /** Mirror of user-service's user.erasure.requested payload (consumed here). */
    public record UserErasureRequested(UUID erasureRequestId, UUID userId, Instant occurredAt) {
    }

    /** Loose mirror of quest-service's quest.* payload; unknown JSON fields are ignored. */
    public record QuestEvent(UUID questId, UUID userId, String title, String status, Instant occurredAt) {
    }

    /** Mirror of report-service's ambient.weather.updated payload (consumed here). */
    public record WeatherEvent(UUID userId, String band, Instant occurredAt) {
    }
    /**
     * Loose mirror of sharing-service's sharing.invitation.*, sharing.proposal.* and
     * sharing.partnership.ended payloads: one shape with every field any of them carries.
     * {@code recipients} says who to tell, so this service never needs to know who is partnered.
     */
    public record SharingEvent(UUID invitationId, UUID proposalId, UUID partnershipId, String kind, UUID actorId,
            String actorName, List<UUID> recipients, UUID sharedExpenseId, Long amount, String note,
            Integer proposerShareBp, UUID settleFrom, UUID settleTo,
            UUID endedBy, String endedByName, String reason,
            UUID goalId, String goalName, UUID contributionId, String reversedKind, Instant occurredAt) {
    }

    /** Loose mirror of quest-service's oath.* payload; unknown JSON fields are ignored. */
    public record OathEvent(UUID oathId, UUID userId, String title, String status, Instant occurredAt) {
    }
}
