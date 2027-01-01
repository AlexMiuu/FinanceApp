package com.personalfinance.sharing.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import com.personalfinance.sharing.entity.InvitationEntity;
import com.personalfinance.sharing.entity.InvitationStatus;

public interface InvitationRepository extends JpaRepository<InvitationEntity, UUID> {

    List<InvitationEntity> findByToUserAndStatusOrderByCreatedAtDesc(UUID toUser, InvitationStatus status);

    List<InvitationEntity> findByFromUserAndStatusOrderByCreatedAtDesc(UUID fromUser, InvitationStatus status);

    List<InvitationEntity> findByFromUserAndToUserAndStatus(UUID fromUser, UUID toUser, InvitationStatus status);

    long countByFromUserAndToUserAndStatus(UUID fromUser, UUID toUser, InvitationStatus status);

    @Query("select i from InvitationEntity i where i.status = :status and (i.fromUser in :users or i.toUser in :users)")
    List<InvitationEntity> findInvolvingAny(List<UUID> users, InvitationStatus status);

    @Query("select i from InvitationEntity i where i.fromUser = :userId or i.toUser = :userId order by i.createdAt desc")
    List<InvitationEntity> findInvolving(UUID userId);

    @Modifying
    @Query("delete from InvitationEntity i where i.fromUser = :userId or i.toUser = :userId")
    int deleteInvolving(UUID userId);
}
