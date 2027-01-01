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
@Table(name = "settlements")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SettlementEntity {

    @Id
    private UUID id;

    @Column(name = "partnership_id", nullable = false)
    private UUID partnershipId;

    @Column(name = "from_user", nullable = false)
    private UUID fromUser;

    @Column(name = "to_user", nullable = false)
    private UUID toUser;

    @Column(nullable = false)
    private long amount;

    @Column(name = "proposal_id", nullable = false)
    private UUID proposalId;

    @Column(name = "settled_at", nullable = false)
    private Instant settledAt;

    public SettlementEntity(UUID partnershipId, UUID fromUser, UUID toUser, long amount, UUID proposalId,
            Instant now) {
        this.id = UUID.randomUUID();
        this.partnershipId = partnershipId;
        this.fromUser = fromUser;
        this.toUser = toUser;
        this.amount = amount;
        this.proposalId = proposalId;
        this.settledAt = now;
    }
}
