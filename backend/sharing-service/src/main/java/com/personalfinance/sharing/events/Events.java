package com.personalfinance.sharing.events;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Events on the pf.events exchange (docs/shared-design.md §6). Each carries who should hear
 * about it ({@code recipients}), so notification-service never has to know who belongs to
 * a partnership. Payloads hold no income and nothing personal beyond what both people
 * already see.
 */
public final class Events {

    private Events() {
    }

    public interface DomainEvent {
        String routingKey();
    }

    /** {@code type}: created | accepted | declined. */
    public record InvitationEvent(String type, UUID invitationId, UUID actorId, String actorName,
            List<UUID> recipients, Instant occurredAt) implements DomainEvent {

        @Override
        public String routingKey() {
            return "sharing.invitation." + type;
        }
    }

    /**
     * {@code type}: created | accepted | declined | withdrawn. {@code proposerShareBp} is set for a split
     * (CREATE_EXPENSE, CHANGE_SPLIT); {@code settleFrom}/{@code settleTo} for SETTLE, where {@code amount}
     * is what changes hands.
     */
    public record ProposalEvent(String type, UUID proposalId, UUID partnershipId, String kind, UUID actorId,
            String actorName, List<UUID> recipients, UUID sharedExpenseId, Long amount, String note,
            Integer proposerShareBp, UUID settleFrom, UUID settleTo, Instant occurredAt) implements DomainEvent {

        @Override
        public String routingKey() {
            return "sharing.proposal." + type;
        }
    }

    /**
     * Money into or out of a shared goal, or an entry cancelled. {@code kind}: DEPOSIT | WITHDRAWAL |
     * REVERSAL; for a reversal, {@code amount} and {@code reversedKind} describe the entry it cancels.
     */
    public record ContributionEvent(UUID contributionId, UUID partnershipId, UUID goalId, String goalName,
            String kind, String reversedKind, long amount, UUID actorId, String actorName, List<UUID> recipients,
            Instant occurredAt) implements DomainEvent {

        @Override
        public String routingKey() {
            return "sharing.contribution.created";
        }
    }

    public record Charge(UUID userId, long amount) {
    }

    /**
     * The full current picture of one shared expense: what it counts against each person's
     * day now. Consumers replace what they held for it, so redelivery is harmless, and the
     * version lets them ignore an older picture that arrives late.
     */
    public record ExpenseChanged(UUID sharedExpenseId, UUID partnershipId, String status, LocalDate occurredOn,
            String categoryKey, String note, List<Charge> charges, int version, Instant occurredAt)
            implements DomainEvent {

        @Override
        public String routingKey() {
            return "sharing.expense.changed";
        }
    }

    /** {@code reason}: LEFT | ERASED. Everything shared between the members is already gone. */
    public record PartnershipEnded(UUID partnershipId, List<UUID> memberIds, UUID endedBy, String endedByName,
            String reason, List<UUID> recipients, Instant occurredAt) implements DomainEvent {

        @Override
        public String routingKey() {
            return "sharing.partnership.ended";
        }
    }

    public record ErasureCompleted(UUID erasureRequestId, UUID userId, String service, Instant occurredAt)
            implements DomainEvent {

        @Override
        public String routingKey() {
            return "user.erasure.completed";
        }
    }

    /** Mirror of user-service's income.updated payload: normalised monthly income in bani (consumed here). */
    public record IncomeUpdated(UUID userId, long monthlyIncome, Instant occurredAt) {
    }

    /** Mirror of user-service's user.erasure.requested payload (consumed here). */
    public record UserErasureRequested(UUID erasureRequestId, UUID userId, Instant occurredAt) {
    }
}
