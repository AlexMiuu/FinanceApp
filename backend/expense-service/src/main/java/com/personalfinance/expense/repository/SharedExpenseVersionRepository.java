package com.personalfinance.expense.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import com.personalfinance.expense.entity.SharedExpenseVersionEntity;

public interface SharedExpenseVersionRepository extends JpaRepository<SharedExpenseVersionEntity, UUID> {

    @Modifying
    @Query("delete from SharedExpenseVersionEntity v where v.partnershipId = :partnershipId")
    int deleteByPartnershipId(UUID partnershipId);
}
