package com.personalfinance.sharing.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.personalfinance.sharing.entity.PartnershipMemberEntity;

public interface PartnershipMemberRepository extends JpaRepository<PartnershipMemberEntity, UUID> {

    Optional<PartnershipMemberEntity> findByUserId(UUID userId);

    List<PartnershipMemberEntity> findByPartnershipId(UUID partnershipId);

    boolean existsByUserIdIn(Collection<UUID> userIds);
}
