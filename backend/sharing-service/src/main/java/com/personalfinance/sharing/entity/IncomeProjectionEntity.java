package com.personalfinance.sharing.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "income_projection")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class IncomeProjectionEntity {

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "monthly_income", nullable = false)
    private long monthlyIncome;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public IncomeProjectionEntity(UUID userId, long monthlyIncome, Instant updatedAt) {
        this.userId = userId;
        this.monthlyIncome = monthlyIncome;
        this.updatedAt = updatedAt;
    }

    /** Events can arrive out of order; only a newer figure replaces the one held. */
    public boolean replaceIfNewer(long income, Instant at) {
        if (!at.isAfter(updatedAt)) {
            return false;
        }
        this.monthlyIncome = income;
        this.updatedAt = at;
        return true;
    }
}
