package com.personalfinance.sharing.entity;

import java.time.Instant;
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
@Table(name = "shared_goals")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SharedGoalEntity {

    @Id
    private UUID id;

    @Column(name = "partnership_id", nullable = false)
    private UUID partnershipId;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private long target;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SharedGoalStatus status;

    @Column(name = "created_by", nullable = false)
    private UUID createdBy;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "closed_at")
    private Instant closedAt;

    @Version
    private int version;

    public SharedGoalEntity(UUID partnershipId, String name, long target, UUID createdBy, Instant now) {
        this.id = UUID.randomUUID();
        this.partnershipId = partnershipId;
        this.name = name;
        this.target = target;
        this.status = SharedGoalStatus.PROPOSED;
        this.createdBy = createdBy;
        this.createdAt = now;
    }

    public void moveTo(SharedGoalStatus next, Instant now) {
        this.status = next;
        if (next == SharedGoalStatus.CLOSED) {
            this.closedAt = now;
        }
    }
}
