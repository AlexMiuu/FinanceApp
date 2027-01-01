package com.personalfinance.expense.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import com.personalfinance.expense.entity.SharedChargeEntity;

public interface SharedChargeRepository extends JpaRepository<SharedChargeEntity, UUID> {

    List<SharedChargeEntity> findByUserIdAndOccurredOnBetweenOrderByOccurredOnDesc(UUID userId, LocalDate from,
            LocalDate to);

    List<SharedChargeEntity> findByUserIdOrderByOccurredOnDesc(UUID userId);

    @Modifying
    @Query("delete from SharedChargeEntity c where c.sharedExpenseId = :sharedExpenseId")
    int deleteBySharedExpenseId(UUID sharedExpenseId);

    @Modifying
    @Query("delete from SharedChargeEntity c where c.partnershipId = :partnershipId")
    int deleteByPartnershipId(UUID partnershipId);

    @Modifying
    @Query("delete from SharedChargeEntity c where c.userId = :userId")
    int deleteByUserId(UUID userId);
}
