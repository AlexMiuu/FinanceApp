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
@Table(name = "partnership_members")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PartnershipMemberEntity {

    @Id
    private UUID id;

    @Column(name = "partnership_id", nullable = false)
    private UUID partnershipId;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "display_name", nullable = false)
    private String displayName;

    @Column(name = "joined_at", nullable = false)
    private Instant joinedAt;

    public PartnershipMemberEntity(UUID partnershipId, UUID userId, String displayName, Instant now) {
        this.id = UUID.randomUUID();
        this.partnershipId = partnershipId;
        this.userId = userId;
        this.displayName = displayName;
        this.joinedAt = now;
    }
}
