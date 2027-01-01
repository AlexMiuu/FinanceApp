package com.personalfinance.notification.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.personalfinance.notification.entity.NotificationEntity;

public interface NotificationRepository extends JpaRepository<NotificationEntity, UUID> {

    List<NotificationEntity> findTop50ByUserIdOrderByCreatedAtDesc(UUID userId);

    List<NotificationEntity> findByUserIdOrderByCreatedAtDesc(UUID userId);

    Optional<NotificationEntity> findByIdAndUserId(UUID id, UUID userId);

    long countByUserIdAndReadAtIsNull(UUID userId);

    List<NotificationEntity> findByUserIdAndReadAtIsNull(UUID userId);

    long deleteByUserId(UUID userId);

    /** Sharing notifications about one partnership, for whoever received them (docs/shared-design.md D5). */
    @Modifying
    @Query(value = "DELETE FROM notifications WHERE type LIKE 'sharing.%' AND data ->> 'partnershipId' = :partnershipId",
            nativeQuery = true)
    int deleteSharingNotificationsForPartnership(@Param("partnershipId") String partnershipId);

    /** Sharing notifications someone else received because of this person, e.g. an invitation they sent. */
    @Modifying
    @Query(value = "DELETE FROM notifications WHERE type LIKE 'sharing.%' AND data ->> 'actorId' = :actorId",
            nativeQuery = true)
    int deleteSharingNotificationsCausedBy(@Param("actorId") String actorId);
}
