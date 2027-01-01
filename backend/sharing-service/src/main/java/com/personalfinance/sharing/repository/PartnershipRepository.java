package com.personalfinance.sharing.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.personalfinance.sharing.entity.PartnershipEntity;

public interface PartnershipRepository extends JpaRepository<PartnershipEntity, UUID> {
}
