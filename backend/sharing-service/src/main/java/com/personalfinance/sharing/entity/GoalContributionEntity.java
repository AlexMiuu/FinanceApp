package com.personalfinance.sharing.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** One line of the contribution log. Never updated, never deleted (except with the partnership). */
@Entity
@Table(name = "goal_contributions")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class GoalContributionEntity {

    @Id
    private UUID id;

    @Column(name = "goal_id", nullable = false)
    private UUID goalId;

    @Column(name = "partnership_id", nullable = false)
    private UUID partnershipId;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ContributionKind kind;

    @Column(nullable = false)
    private long amount;

    @Column(name = "reverses_id")
    private UUID reversesId;

    private String note;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public GoalContributionEntity(UUID goalId, UUID partnershipId, UUID userId, ContributionKind kind, long amount,
            UUID reversesId, String note, Instant now) {
        this.id = UUID.randomUUID();
        this.goalId = goalId;
        this.partnershipId = partnershipId;
        this.userId = userId;
        this.kind = kind;
        this.amount = amount;
        this.reversesId = reversesId;
        this.note = note;
        this.createdAt = now;
    }
}
