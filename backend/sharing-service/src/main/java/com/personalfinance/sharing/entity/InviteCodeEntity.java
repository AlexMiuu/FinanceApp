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
@Table(name = "invite_codes")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class InviteCodeEntity {

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(nullable = false, unique = true)
    private String code;

    @Column(name = "owner_name", nullable = false)
    private String ownerName;

    @Column(name = "rotated_at", nullable = false)
    private Instant rotatedAt;

    public InviteCodeEntity(UUID userId, String code, String ownerName, Instant now) {
        this.userId = userId;
        this.code = code;
        this.ownerName = ownerName;
        this.rotatedAt = now;
    }

    public void rotate(String newCode, Instant now) {
        this.code = newCode;
        this.rotatedAt = now;
    }

    public void rename(String name) {
        this.ownerName = name;
    }
}
