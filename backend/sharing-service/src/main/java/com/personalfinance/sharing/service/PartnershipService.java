package com.personalfinance.sharing.service;

import static com.personalfinance.sharing.service.RequestGuards.requireUser;

import java.time.Clock;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.personalfinance.sharing.dto.InvitationDto;
import com.personalfinance.sharing.dto.PartnershipDto;
import com.personalfinance.sharing.dto.PersonDto;
import com.personalfinance.sharing.entity.InvitationStatus;
import com.personalfinance.sharing.entity.PartnershipMemberEntity;
import com.personalfinance.sharing.events.Events;
import com.personalfinance.sharing.mapper.SharingMapper;
import com.personalfinance.sharing.repository.IncomeProjectionRepository;
import com.personalfinance.sharing.repository.InvitationRepository;
import com.personalfinance.sharing.repository.PartnershipMemberRepository;
import com.personalfinance.sharing.repository.PartnershipRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class PartnershipService {

    public static final String ENDED_LEFT = "LEFT";
    public static final String ENDED_ERASED = "ERASED";

    private final PartnershipRepository partnerships;
    private final PartnershipMemberRepository members;
    private final InvitationRepository invitations;
    private final IncomeProjectionRepository incomes;
    private final SharingMapper mapper;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    @Transactional(readOnly = true)
    public Optional<Membership> membershipOf(UUID userId) {
        return members.findByUserId(userId)
                .map(self -> new Membership(self.getPartnershipId(), userId,
                        members.findByPartnershipId(self.getPartnershipId())));
    }

    /** Every shared read and write starts here: no partnership, nothing to share. */
    public Membership requireMembership(UUID userId) {
        return membershipOf(requireUser(userId)).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.CONFLICT, "You are not sharing with anyone"));
    }

    @Transactional(readOnly = true)
    public ResponseEntity<?> view(UUID userId) {
        requireUser(userId);
        List<InvitationDto> sent = invitations
                .findByFromUserAndStatusOrderByCreatedAtDesc(userId, InvitationStatus.PENDING).stream()
                .filter(i -> i.isOpen(clock.instant()))
                .map(i -> mapper.toDto(i, userId))
                .toList();
        return ResponseEntity.ok(membershipOf(userId)
                .map(m -> {
                    PartnershipMemberEntity partner = m.partner();
                    return new PartnershipDto("ACTIVE", m.partnershipId(),
                            new PersonDto(partner.getUserId(), partner.getDisplayName()),
                            partner.getJoinedAt(), List.<InvitationDto>of());
                })
                .orElseGet(() -> new PartnershipDto(sent.isEmpty() ? "NONE" : "INVITED", null, null, null, sent)));
    }

    /**
     * Leaving deletes everything the two shared, as erasure does (docs/shared-design.md Q3
     * default). The database cascade takes members, expenses, shares and proposals with it.
     */
    @Transactional
    public ResponseEntity<?> leave(UUID userId, String name) {
        Membership membership = requireMembership(userId);
        end(membership, userId, name, ENDED_LEFT);
        return ResponseEntity.noContent().build();
    }

    /** Deletes the partnership and tells everyone else; shared by leaving and erasure. */
    @Transactional
    public void end(Membership membership, UUID endedBy, String endedByName, String reason) {
        partnerships.deleteById(membership.partnershipId());
        // Nobody may see these incomes any more (D6), so they go with the partnership.
        incomes.deleteAllById(membership.memberIds());
        events.publishEvent(new Events.PartnershipEnded(membership.partnershipId(), membership.memberIds(),
                endedBy, endedByName, reason, membership.others(), clock.instant()));
    }
}
