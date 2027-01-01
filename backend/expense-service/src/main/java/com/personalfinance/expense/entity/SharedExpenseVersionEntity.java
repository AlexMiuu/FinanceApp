package com.personalfinance.expense.entity;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "shared_expense_versions")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SharedExpenseVersionEntity {

    @Id
    @Column(name = "shared_expense_id")
    private UUID sharedExpenseId;

    @Column(name = "partnership_id", nullable = false)
    private UUID partnershipId;

    @Column(nullable = false)
    private int version;

    public SharedExpenseVersionEntity(UUID sharedExpenseId, UUID partnershipId, int version) {
        this.sharedExpenseId = sharedExpenseId;
        this.partnershipId = partnershipId;
        this.version = version;
    }

    public void advanceTo(int newer) {
        this.version = newer;
    }
}
