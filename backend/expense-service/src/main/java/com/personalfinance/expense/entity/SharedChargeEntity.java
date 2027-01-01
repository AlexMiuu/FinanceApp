package com.personalfinance.expense.entity;

import java.time.LocalDate;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** What one shared expense counts against one person's day. Written only from sharing events. */
@Entity
@Table(name = "shared_charges")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SharedChargeEntity {

    @Id
    private UUID id;

    @Column(name = "shared_expense_id", nullable = false)
    private UUID sharedExpenseId;

    @Column(name = "partnership_id", nullable = false)
    private UUID partnershipId;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(nullable = false)
    private long amount;

    @Column(name = "category_key", nullable = false)
    private String categoryKey;

    private String note;

    @Column(name = "occurred_on", nullable = false)
    private LocalDate occurredOn;

    @Column(nullable = false)
    private String status;

    public SharedChargeEntity(UUID sharedExpenseId, UUID partnershipId, UUID userId, long amount,
            String categoryKey, String note, LocalDate occurredOn, String status) {
        this.id = UUID.randomUUID();
        this.sharedExpenseId = sharedExpenseId;
        this.partnershipId = partnershipId;
        this.userId = userId;
        this.amount = amount;
        this.categoryKey = categoryKey;
        this.note = note;
        this.occurredOn = occurredOn;
        this.status = status;
    }
}
