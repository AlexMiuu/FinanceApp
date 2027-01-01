package com.personalfinance.sharing.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.personalfinance.sharing.entity.SettlementEntity;

public interface SettlementRepository extends JpaRepository<SettlementEntity, UUID> {

    List<SettlementEntity> findByPartnershipIdOrderBySettledAtDesc(UUID partnershipId);
}
