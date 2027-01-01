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
@Table(name = "partnerships")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PartnershipEntity {

    @Id
    private UUID id;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public PartnershipEntity(Instant now) {
        this.id = UUID.randomUUID();
        this.createdAt = now;
    }
}
