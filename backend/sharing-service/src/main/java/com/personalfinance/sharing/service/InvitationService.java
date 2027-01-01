package com.personalfinance.sharing.service;

import static com.personalfinance.sharing.service.RequestGuards.badRequest;
import static com.personalfinance.sharing.service.RequestGuards.conflict;
import static com.personalfinance.sharing.service.RequestGuards.forbidden;
import static com.personalfinance.sharing.service.RequestGuards.requireBody;
import static com.personalfinance.sharing.service.RequestGuards.requireFound;
import static com.personalfinance.sharing.service.RequestGuards.requireId;
import static com.personalfinance.sharing.service.RequestGuards.requireUser;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.personalfinance.sharing.config.SharingProperties;
import com.personalfinance.sharing.dto.SendInvitationRequestDto;
import com.personalfinance.sharing.entity.InvitationEntity;
import com.personalfinance.sharing.entity.InvitationStatus;
import com.personalfinance.sharing.entity.InviteCodeEntity;
import com.personalfinance.sharing.entity.PartnershipEntity;
import com.personalfinance.sharing.entity.PartnershipMemberEntity;
import com.personalfinance.sharing.events.Events;
import com.personalfinance.sharing.mapper.SharingMapper;
import com.personalfinance.sharing.repository.InvitationRepository;
import com.personalfinance.sharing.repository.InviteCodeRepository;
import com.personalfinance.sharing.repository.PartnershipMemberRepository;
import com.personalfinance.sharing.repository.PartnershipRepository;

import lombok.RequiredArgsConstructor;

/**
 * Someone types another person's invite code; that person is asked, and a partnership exists
 * only once they accept (docs/shared-design.md §4).
 */
@Service
@RequiredArgsConstructor
public class InvitationService {

    private final InviteCodeRepository codes;
    private final InvitationRepository invitations;
    private final PartnershipRepository partnerships;
    private final PartnershipMemberRepository members;
    private final SharingMapper mapper;
    private final InvitationAttempts attempts;
    private final SharingProperties properties;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    @Transactional
    public ResponseEntity<?> send(UUID userId, String name, SendInvitationRequestDto request) {
        requireUser(userId);
        requireBody(request);
        attempts.record(userId);
        Instant now = clock.instant();

        String code = InviteCodes.normalize(request.code());
        if (code.isEmpty()) {
            throw badRequest("That is not an invite code");
        }
        InviteCodeEntity target = requireFound(codes.findByCode(code), "No one has that code");
        UUID to = target.getUserId();
        if (to.equals(userId)) {
            throw badRequest("That is your own code");
        }
        if (members.existsByUserIdIn(List.of(userId, to))) {
            throw conflict("One of you is already sharing with someone");
        }
        expireLapsed(userId, to, now);
        expireLapsed(to, userId, now);
        if (!invitations.findByFromUserAndToUserAndStatus(userId, to, InvitationStatus.PENDING).isEmpty()) {
            throw conflict("You have already invited them");
        }
        if (!invitations.findByFromUserAndToUserAndStatus(to, userId, InvitationStatus.PENDING).isEmpty()) {
            throw conflict("They have already invited you. Accept their invitation instead");
        }
        if (invitations.countByFromUserAndToUserAndStatus(userId, to, InvitationStatus.DECLINED)
                >= properties.maxDeclinedInvitations()) {
            throw forbidden("They are not taking invitations from you");
        }

        InvitationEntity invitation = invitations.save(new InvitationEntity(
                userId, name, to, target.getOwnerName(), now, now.plus(properties.invitationTtl())));
        events.publishEvent(new Events.InvitationEvent("created", invitation.getId(), userId, name,
                List.of(to), now));
        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toDto(invitation, userId));
    }

    /** Accepting starts the partnership and closes every other open invitation to or from either person. */
    @Transactional
    public ResponseEntity<?> accept(UUID userId, String name, UUID invitationId) {
        InvitationEntity invitation = openIncoming(userId, invitationId);
        Instant now = clock.instant();
        if (members.existsByUserIdIn(List.of(userId, invitation.getFromUser()))) {
            throw conflict("One of you is already sharing with someone");
        }

        PartnershipEntity partnership = partnerships.save(new PartnershipEntity(now));
        members.save(new PartnershipMemberEntity(partnership.getId(), invitation.getFromUser(),
                invitation.getFromName(), now));
        members.save(new PartnershipMemberEntity(partnership.getId(), userId, name, now));
        invitation.close(InvitationStatus.ACCEPTED, now);
        invitations.findInvolvingAny(List.of(userId, invitation.getFromUser()), InvitationStatus.PENDING)
                .forEach(other -> other.close(InvitationStatus.CANCELLED, now));

        events.publishEvent(new Events.InvitationEvent("accepted", invitation.getId(), userId, name,
                List.of(invitation.getFromUser()), now));
        return ResponseEntity.ok(mapper.toDto(invitation, userId));
    }

    @Transactional
    public ResponseEntity<?> decline(UUID userId, String name, UUID invitationId) {
        InvitationEntity invitation = openIncoming(userId, invitationId);
        Instant now = clock.instant();
        invitation.close(InvitationStatus.DECLINED, now);
        events.publishEvent(new Events.InvitationEvent("declined", invitation.getId(), userId, name,
                List.of(invitation.getFromUser()), now));
        return ResponseEntity.ok(mapper.toDto(invitation, userId));
    }

    /** The sender takes it back. The other person is not told; the invitation simply goes away. */
    @Transactional
    public ResponseEntity<?> cancel(UUID userId, UUID invitationId) {
        requireUser(userId);
        requireId(invitationId, "Invitation");
        InvitationEntity invitation = requireFound(invitations.findById(invitationId)
                .filter(i -> i.getFromUser().equals(userId)), "Invitation not found");
        if (invitation.getStatus() != InvitationStatus.PENDING) {
            throw conflict("That invitation is no longer open");
        }
        invitation.close(InvitationStatus.CANCELLED, clock.instant());
        return ResponseEntity.ok(mapper.toDto(invitation, userId));
    }

    private InvitationEntity openIncoming(UUID userId, UUID invitationId) {
        requireUser(userId);
        requireId(invitationId, "Invitation");
        InvitationEntity invitation = requireFound(invitations.findById(invitationId)
                .filter(i -> i.getToUser().equals(userId)), "Invitation not found");
        Instant now = clock.instant();
        if (invitation.getStatus() == InvitationStatus.PENDING && !invitation.isOpen(now)) {
            invitation.close(InvitationStatus.EXPIRED, now);
        }
        if (!invitation.isOpen(now)) {
            throw conflict("That invitation is no longer open");
        }
        return invitation;
    }

    /** A lapsed invitation still holds the one-pending-per-pair index until it is marked. */
    private void expireLapsed(UUID from, UUID to, Instant now) {
        invitations.findByFromUserAndToUserAndStatus(from, to, InvitationStatus.PENDING).stream()
                .filter(i -> !i.isOpen(now))
                .forEach(i -> i.close(InvitationStatus.EXPIRED, now));
        invitations.flush();
    }
}
