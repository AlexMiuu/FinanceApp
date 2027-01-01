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

@Entity
@Table(name = "proposal_responses")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ProposalResponseEntity {

    @Id
    private UUID id;

    @Column(name = "proposal_id", nullable = false)
    private UUID proposalId;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Decision decision;

    @Column(name = "responded_at", nullable = false)
    private Instant respondedAt;

    public ProposalResponseEntity(UUID proposalId, UUID userId, Decision decision, Instant now) {
        this.id = UUID.randomUUID();
        this.proposalId = proposalId;
        this.userId = userId;
        this.decision = decision;
        this.respondedAt = now;
    }
}
