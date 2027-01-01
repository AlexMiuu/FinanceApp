package com.personalfinance.sharing.entity;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "shared_expenses")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SharedExpenseEntity {

    @Id
    private UUID id;

    @Column(name = "partnership_id", nullable = false)
    private UUID partnershipId;

    @Column(name = "paid_by", nullable = false)
    private UUID paidBy;

    @Column(nullable = false)
    private long amount;

    @Column(name = "category_key", nullable = false)
    private String categoryKey;

    private String note;

    @Column(name = "occurred_on", nullable = false)
    private LocalDate occurredOn;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SharedExpenseStatus status;

    @Column(name = "created_by", nullable = false)
    private UUID createdBy;

    @Column(name = "settlement_id")
    private UUID settlementId;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Version
    private int version;

    public SharedExpenseEntity(UUID partnershipId, UUID paidBy, long amount, CategoryKey category, String note,
            LocalDate occurredOn, UUID createdBy, Instant now) {
        this.id = UUID.randomUUID();
        this.partnershipId = partnershipId;
        this.paidBy = paidBy;
        this.amount = amount;
        this.categoryKey = category.key();
        this.note = note;
        this.occurredOn = occurredOn;
        this.status = SharedExpenseStatus.PROPOSED;
        this.createdBy = createdBy;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public void moveTo(SharedExpenseStatus next, Instant now) {
        this.status = next;
        this.updatedAt = now;
    }

    public boolean isSettled() {
        return settlementId != null;
    }

    /** Agreed and not yet settled: what the balance counts and what can still change. */
    public boolean isOpen() {
        return status == SharedExpenseStatus.ACTIVE && settlementId == null;
    }

    public void settle(UUID settlement, Instant now) {
        this.settlementId = settlement;
        this.updatedAt = now;
    }

    public boolean proposedByPayer() {
        return createdBy.equals(paidBy);
    }
}
