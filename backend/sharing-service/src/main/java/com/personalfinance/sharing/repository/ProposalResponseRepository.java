package com.personalfinance.sharing.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.personalfinance.sharing.entity.ProposalResponseEntity;

public interface ProposalResponseRepository extends JpaRepository<ProposalResponseEntity, UUID> {

    List<ProposalResponseEntity> findByProposalId(UUID proposalId);

    boolean existsByProposalIdAndUserId(UUID proposalId, UUID userId);
}
