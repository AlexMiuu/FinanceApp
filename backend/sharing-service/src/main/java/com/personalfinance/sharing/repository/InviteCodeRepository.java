package com.personalfinance.sharing.repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.personalfinance.sharing.entity.InviteCodeEntity;

public interface InviteCodeRepository extends JpaRepository<InviteCodeEntity, UUID> {

    Optional<InviteCodeEntity> findByCode(String code);

    boolean existsByCode(String code);
}
