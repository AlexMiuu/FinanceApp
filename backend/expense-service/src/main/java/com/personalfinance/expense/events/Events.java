package com.personalfinance.expense.events;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Domain events published to the pf.events exchange (DESIGN.md event catalog).
 * Expense events carry a denormalized category snapshot so report/quest
 * projections never have to call back into this service.
 */
public final class Events {

    private Events() {
    }

    public sealed interface DomainEvent permits ExpenseChanged, ExpenseDeleted, CategoryChanged, CategoryDeleted,
            ErasureCompleted {
        String routingKey();
    }

    public record ExpenseChanged(
            UUID expenseId,
            UUID userId,
            UUID categoryId,
            String categoryPath,
            boolean categoryMandatory,   // effective: the category or its parent is mandatory
            long amount,
            String currency,
            String note,
            LocalDate expenseDate,
            Instant occurredAt,
            boolean created) implements DomainEvent {

        @Override
        public String routingKey() {
            return created ? "expense.created" : "expense.updated";
        }
    }

    public record ExpenseDeleted(UUID expenseId, UUID userId, Instant occurredAt) implements DomainEvent {

        @Override
        public String routingKey() {
            return "expense.deleted";
        }
    }

    public record CategoryChanged(
            UUID categoryId,
            UUID userId,
            String name,
            UUID parentId,
            boolean mandatory,
            Instant occurredAt) implements DomainEvent {

        @Override
        public String routingKey() {
            return "category.updated";
        }
    }

    public record CategoryDeleted(UUID categoryId, UUID userId, Instant occurredAt) implements DomainEvent {

        @Override
        public String routingKey() {
            return "category.deleted";
        }
    }

    public record ErasureCompleted(UUID erasureRequestId, UUID userId, String service, Instant occurredAt)
            implements DomainEvent {

        @Override
        public String routingKey() {
            return "user.erasure.completed";
        }
    }

    /** Mirror of user-service's user.registered payload (consumed here). */
    public record UserRegistered(UUID userId, String email, String displayName, Instant occurredAt) {
    }

    /** Mirror of user-service's user.erasure.requested payload (consumed here). */
    /** Mirror of sharing-service's sharing.expense.changed payload (consumed here). */
    public record SharedExpenseChanged(UUID sharedExpenseId, UUID partnershipId, String status,
            LocalDate occurredOn, String categoryKey, String note, List<SharedCharge> charges,
            int version, Instant occurredAt) {
    }

    public record SharedCharge(UUID userId, long amount) {
    }

    /** Mirror of sharing-service's sharing.partnership.ended payload (consumed here). */
    public record PartnershipEnded(UUID partnershipId, List<UUID> memberIds, String reason,
            Instant occurredAt) {
    }

    public record UserErasureRequested(UUID erasureRequestId, UUID userId, Instant occurredAt) {
    }
}
