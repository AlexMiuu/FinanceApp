package com.personalfinance.sharing.entity;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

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
@Table(name = "proposals")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ProposalEntity {

    @Id
    private UUID id;

    @Column(name = "partnership_id", nullable = false)
    private UUID partnershipId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ProposalKind kind;

    @Column(name = "shared_expense_id")
    private UUID sharedExpenseId;

    @Column(name = "shared_goal_id")
    private UUID sharedGoalId;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false)
    private Map<String, Object> payload;

    @Column(name = "proposed_by", nullable = false)
    private UUID proposedBy;

    @Column(name = "proposer_name", nullable = false)
    private String proposerName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ProposalStatus status;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "decided_at")
    private Instant decidedAt;

    @Version
    private int version;

    public ProposalEntity(UUID partnershipId, ProposalKind kind, UUID sharedExpenseId, Map<String, Object> payload,
            UUID proposedBy, String proposerName, Instant now) {
        this.id = UUID.randomUUID();
        this.partnershipId = partnershipId;
        this.kind = kind;
        this.sharedExpenseId = sharedExpenseId;
        this.payload = new HashMap<>(payload);
        this.proposedBy = proposedBy;
        this.proposerName = proposerName;
        this.status = ProposalStatus.PENDING;
        this.createdAt = now;
    }

    /** A proposal about a shared goal rather than an expense. */
    public static ProposalEntity aboutGoal(UUID partnershipId, ProposalKind kind, UUID goalId,
            Map<String, Object> payload, UUID proposedBy, String proposerName, Instant now) {
        ProposalEntity proposal = new ProposalEntity(partnershipId, kind, null, payload, proposedBy, proposerName, now);
        proposal.sharedGoalId = goalId;
        return proposal;
    }

    public Map<String, Object> getPayload() {
        return payload == null ? Map.of() : Map.copyOf(payload);
    }

    public boolean isPending() {
        return status == ProposalStatus.PENDING;
    }

    public void decide(ProposalStatus outcome, Instant now) {
        this.status = outcome;
        this.decidedAt = now;
    }
}
