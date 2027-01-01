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
@Table(name = "invitations")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class InvitationEntity {

    @Id
    private UUID id;

    @Column(name = "from_user", nullable = false)
    private UUID fromUser;

    @Column(name = "from_name", nullable = false)
    private String fromName;

    @Column(name = "to_user", nullable = false)
    private UUID toUser;

    @Column(name = "to_name", nullable = false)
    private String toName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private InvitationStatus status;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "responded_at")
    private Instant respondedAt;

    public InvitationEntity(UUID fromUser, String fromName, UUID toUser, String toName, Instant now, Instant expiresAt) {
        this.id = UUID.randomUUID();
        this.fromUser = fromUser;
        this.fromName = fromName;
        this.toUser = toUser;
        this.toName = toName;
        this.status = InvitationStatus.PENDING;
        this.createdAt = now;
        this.expiresAt = expiresAt;
    }

    /** Pending and not yet past its expiry: the only state an invitation can be answered in. */
    public boolean isOpen(Instant now) {
        return status == InvitationStatus.PENDING && now.isBefore(expiresAt);
    }

    public void close(InvitationStatus outcome, Instant now) {
        this.status = outcome;
        this.respondedAt = now;
    }
}
