package com.personalfinance.sharing.repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.personalfinance.sharing.entity.SharedExpenseEntity;
import com.personalfinance.sharing.entity.SharedExpenseStatus;

public interface SharedExpenseRepository extends JpaRepository<SharedExpenseEntity, UUID> {

    Optional<SharedExpenseEntity> findByIdAndPartnershipId(UUID id, UUID partnershipId);

    @Query("""
            select e from SharedExpenseEntity e
            where e.partnershipId = :partnershipId and e.status in :statuses
              and e.occurredOn >= :from and e.occurredOn <= :to
            order by e.occurredOn desc, e.createdAt desc""")
    List<SharedExpenseEntity> findVisible(UUID partnershipId, Collection<SharedExpenseStatus> statuses,
            LocalDate from, LocalDate to);

    List<SharedExpenseEntity> findByPartnershipIdOrderByOccurredOnDesc(UUID partnershipId);

    /** The balance's rows: agreed and not settled. */
    @Query("""
            select e from SharedExpenseEntity e
            where e.partnershipId = :partnershipId and e.status = com.personalfinance.sharing.entity.SharedExpenseStatus.ACTIVE
              and e.settlementId is null""")
    List<SharedExpenseEntity> findOpen(UUID partnershipId);
}
