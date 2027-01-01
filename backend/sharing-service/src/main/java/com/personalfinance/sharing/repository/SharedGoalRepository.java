package com.personalfinance.sharing.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import jakarta.persistence.LockModeType;

import com.personalfinance.sharing.entity.SharedGoalEntity;
import com.personalfinance.sharing.entity.SharedGoalStatus;

public interface SharedGoalRepository extends JpaRepository<SharedGoalEntity, UUID> {

    Optional<SharedGoalEntity> findByIdAndPartnershipId(UUID id, UUID partnershipId);

    List<SharedGoalEntity> findByPartnershipIdAndStatusInOrderByCreatedAtAsc(UUID partnershipId,
            Collection<SharedGoalStatus> statuses);

    List<SharedGoalEntity> findByPartnershipIdOrderByCreatedAtAsc(UUID partnershipId);

    /**
     * Locks the goal while money goes in or out, so two withdrawals at once cannot take out more
     * than the person put in.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select g from SharedGoalEntity g where g.id = :id and g.partnershipId = :partnershipId")
    Optional<SharedGoalEntity> findForContribution(UUID id, UUID partnershipId);
}
