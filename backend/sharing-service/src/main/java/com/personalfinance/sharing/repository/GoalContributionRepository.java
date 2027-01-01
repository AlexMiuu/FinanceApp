package com.personalfinance.sharing.repository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.personalfinance.sharing.entity.GoalContributionEntity;

public interface GoalContributionRepository extends JpaRepository<GoalContributionEntity, UUID> {

    List<GoalContributionEntity> findByGoalIdIn(List<UUID> goalIds);

    List<GoalContributionEntity> findByGoalIdOrderByCreatedAtAsc(UUID goalId);

    /** The log for a period, newest first; [from, to). */
    List<GoalContributionEntity> findByPartnershipIdAndCreatedAtGreaterThanEqualAndCreatedAtLessThanOrderByCreatedAtDesc(
            UUID partnershipId, Instant from, Instant to);

    List<GoalContributionEntity> findByPartnershipIdOrderByCreatedAtDesc(UUID partnershipId);

    boolean existsByReversesId(UUID reversesId);
}
