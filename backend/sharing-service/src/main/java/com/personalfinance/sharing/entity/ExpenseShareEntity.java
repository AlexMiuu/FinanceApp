package com.personalfinance.sharing.entity;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "expense_shares")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ExpenseShareEntity {

    @Id
    private UUID id;

    @Column(name = "shared_expense_id", nullable = false)
    private UUID sharedExpenseId;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "share_bp", nullable = false)
    private int shareBp;

    @Column(nullable = false)
    private long amount;

    public ExpenseShareEntity(UUID sharedExpenseId, UUID userId, int shareBp, long amount) {
        this.id = UUID.randomUUID();
        this.sharedExpenseId = sharedExpenseId;
        this.userId = userId;
        this.shareBp = shareBp;
        this.amount = amount;
    }
}
