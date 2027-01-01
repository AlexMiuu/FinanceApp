package com.personalfinance.sharing.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.personalfinance.sharing.entity.ProposalEntity;
import com.personalfinance.sharing.entity.ProposalKind;
import com.personalfinance.sharing.entity.ProposalStatus;

public interface ProposalRepository extends JpaRepository<ProposalEntity, UUID> {

    Optional<ProposalEntity> findByIdAndPartnershipId(UUID id, UUID partnershipId);

    List<ProposalEntity> findByPartnershipIdAndStatusOrderByCreatedAtDesc(UUID partnershipId, ProposalStatus status);

    List<ProposalEntity> findBySharedExpenseIdInAndStatus(Collection<UUID> sharedExpenseIds, ProposalStatus status);

    List<ProposalEntity> findByPartnershipIdOrderByCreatedAtDesc(UUID partnershipId);

    boolean existsBySharedExpenseIdAndStatus(UUID sharedExpenseId, ProposalStatus status);

    boolean existsBySharedGoalIdAndStatus(UUID sharedGoalId, ProposalStatus status);

    List<ProposalEntity> findBySharedGoalIdInAndStatus(Collection<UUID> sharedGoalIds, ProposalStatus status);

    List<ProposalEntity> findByPartnershipIdAndKindAndStatus(UUID partnershipId, ProposalKind kind,
            ProposalStatus status);
}
