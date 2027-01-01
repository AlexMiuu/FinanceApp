package com.personalfinance.sharing.repository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.personalfinance.sharing.entity.ExpenseShareEntity;

public interface ExpenseShareRepository extends JpaRepository<ExpenseShareEntity, UUID> {

    List<ExpenseShareEntity> findBySharedExpenseId(UUID sharedExpenseId);

    List<ExpenseShareEntity> findBySharedExpenseIdIn(Collection<UUID> sharedExpenseIds);

    void deleteBySharedExpenseId(UUID sharedExpenseId);
}
