package com.personalfinance.sharing.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.personalfinance.sharing.entity.IncomeProjectionEntity;

public interface IncomeProjectionRepository extends JpaRepository<IncomeProjectionEntity, UUID> {
}
