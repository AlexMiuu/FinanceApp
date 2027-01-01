package com.personalfinance.sharing.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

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

class InvitationServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-28T10:00:00Z");
    private static final String MIHAI_CODE = "7K2QFM9XRT";

    private final UUID ana = UUID.randomUUID();
    private final UUID mihai = UUID.randomUUID();
    private final Clock clock = Clock.fixed(NOW, ZoneOffset.UTC);

    private InviteCodeRepository codes;
    private InvitationRepository invitations;
    private PartnershipRepository partnerships;
    private PartnershipMemberRepository members;
    private List<Object> published;
    private List<PartnershipMemberEntity> savedMembers;
    private InvitationService service;

    @BeforeEach
    void setUp() {
        codes = mock(InviteCodeRepository.class);
        invitations = mock(InvitationRepository.class);
        partnerships = mock(PartnershipRepository.class);
        members = mock(PartnershipMemberRepository.class);
        published = new ArrayList<>();
        savedMembers = new ArrayList<>();
        when(invitations.save(any())).thenAnswer(i -> i.getArgument(0));
        when(partnerships.save(any())).thenAnswer(i -> i.getArgument(0));
        when(members.save(any())).thenAnswer(i -> {
            savedMembers.add(i.getArgument(0));
            return i.getArgument(0);
        });
        when(codes.findByCode(MIHAI_CODE))
                .thenReturn(Optional.of(new InviteCodeEntity(mihai, MIHAI_CODE, "Mihai", NOW)));
        service = new InvitationService(codes, invitations, partnerships, members, new SharingMapper(),
                new InvitationAttempts(clock), new SharingProperties(Duration.ofDays(14), 3), published::add, clock);
    }

    private static HttpStatus statusOf(Throwable thrown) {
        return HttpStatus.valueOf(((ResponseStatusException) thrown).getStatusCode().value());
    }

    @Test
    void sendingAValidCodeInvitesItsOwnerAndTellsThem() {
        // When Ana types Mihai's code, grouped and in lower case
        service.send(ana, "Ana", new SendInvitationRequestDto("7k2qf-m9xrt"));

        // Then Mihai is invited and told, and the invitation lapses in 14 days
        verify(invitations).save(any(InvitationEntity.class));
        assertThat(published).singleElement().isInstanceOfSatisfying(Events.InvitationEvent.class, e -> {
            assertThat(e.routingKey()).isEqualTo("sharing.invitation.created");
            assertThat(e.recipients()).containsExactly(mihai);
            assertThat(e.actorName()).isEqualTo("Ana");
        });
    }

    @Test
    void anUnknownOrMalformedCodeIsRejected() {
        assertThat(statusOf(catchSend("ZZZZZZZZZZ"))).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(statusOf(catchSend("not a code"))).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(published).isEmpty();
    }

    @Test
    void yourOwnCodeIsRejected() {
        assertThat(statusOf(catchSendAs(mihai))).isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void someoneAlreadySharingCannotBeInvited() {
        when(members.existsByUserIdIn(anyList())).thenReturn(true);
        assertThat(statusOf(catchSend(MIHAI_CODE))).isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void theyAlreadyInvitedYouSoYouAcceptInstead() {
        when(invitations.findByFromUserAndToUserAndStatus(mihai, ana, InvitationStatus.PENDING))
                .thenReturn(List.of(new InvitationEntity(mihai, "Mihai", ana, "Ana", NOW, NOW.plusSeconds(60))));
        assertThat(statusOf(catchSend(MIHAI_CODE))).isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void afterThreeDeclinesTheyStopReceivingInvitationsFromYou() {
        when(invitations.countByFromUserAndToUserAndStatus(ana, mihai, InvitationStatus.DECLINED)).thenReturn(3L);
        assertThat(statusOf(catchSend(MIHAI_CODE))).isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void tooManyTriesInAFewMinutesAreRefused() {
        for (int i = 0; i < InvitationAttempts.MAX_ATTEMPTS; i++) {
            catchSend("ZZZZZZZZZZ");
        }
        assertThat(statusOf(catchSend(MIHAI_CODE))).isEqualTo(HttpStatus.TOO_MANY_REQUESTS);
    }

    @Test
    void acceptingCreatesThePartnershipAndClosesOtherInvitations() {
        // Given Mihai invited Ana, and someone else invited Mihai too
        InvitationEntity invitation = new InvitationEntity(mihai, "Mihai", ana, "Ana", NOW, NOW.plusSeconds(3600));
        InvitationEntity other = new InvitationEntity(UUID.randomUUID(), "Ioana", mihai, "Mihai", NOW,
                NOW.plusSeconds(3600));
        when(invitations.findById(invitation.getId())).thenReturn(Optional.of(invitation));
        when(invitations.findInvolvingAny(anyList(), any())).thenReturn(List.of(other));

        // When Ana accepts
        service.accept(ana, "Ana", invitation.getId());

        // Then both are members, the other invitation is cancelled and Mihai is told
        verify(partnerships).save(any(PartnershipEntity.class));
        assertThat(savedMembers).extracting(PartnershipMemberEntity::getUserId).containsExactlyInAnyOrder(ana, mihai);
        assertThat(invitation.getStatus()).isEqualTo(InvitationStatus.ACCEPTED);
        assertThat(other.getStatus()).isEqualTo(InvitationStatus.CANCELLED);
        assertThat(published).singleElement().isInstanceOfSatisfying(Events.InvitationEvent.class,
                e -> assertThat(e.recipients()).containsExactly(mihai));
    }

    @Test
    void onlyTheInviteeCanAnswer() {
        InvitationEntity invitation = new InvitationEntity(mihai, "Mihai", ana, "Ana", NOW, NOW.plusSeconds(3600));
        when(invitations.findById(invitation.getId())).thenReturn(Optional.of(invitation));

        assertThatThrownBy(() -> service.accept(mihai, "Mihai", invitation.getId()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void aLapsedInvitationCannotBeAccepted() {
        InvitationEntity invitation = new InvitationEntity(mihai, "Mihai", ana, "Ana", NOW.minusSeconds(7200),
                NOW.minusSeconds(60));
        when(invitations.findById(invitation.getId())).thenReturn(Optional.of(invitation));

        assertThatThrownBy(() -> service.accept(ana, "Ana", invitation.getId()))
                .satisfies(e -> assertThat(statusOf(e)).isEqualTo(HttpStatus.CONFLICT));
        verify(partnerships, never()).save(any());
    }

    @Test
    void decliningTellsTheSenderAndCancellingTellsNobody() {
        InvitationEntity toDecline = new InvitationEntity(mihai, "Mihai", ana, "Ana", NOW, NOW.plusSeconds(3600));
        InvitationEntity toCancel = new InvitationEntity(ana, "Ana", mihai, "Mihai", NOW, NOW.plusSeconds(3600));
        when(invitations.findById(toDecline.getId())).thenReturn(Optional.of(toDecline));
        when(invitations.findById(toCancel.getId())).thenReturn(Optional.of(toCancel));

        service.decline(ana, "Ana", toDecline.getId());
        service.cancel(ana, toCancel.getId());

        assertThat(toDecline.getStatus()).isEqualTo(InvitationStatus.DECLINED);
        assertThat(toCancel.getStatus()).isEqualTo(InvitationStatus.CANCELLED);
        assertThat(published).singleElement().isInstanceOfSatisfying(Events.InvitationEvent.class,
                e -> assertThat(e.routingKey()).isEqualTo("sharing.invitation.declined"));
    }

    private Throwable catchSend(String code) {
        return catchThrowableOf(() -> service.send(ana, "Ana", new SendInvitationRequestDto(code)));
    }

    private Throwable catchSendAs(UUID sender) {
        return catchThrowableOf(() -> service.send(sender, "Mihai", new SendInvitationRequestDto(MIHAI_CODE)));
    }

    private static Throwable catchThrowableOf(Runnable action) {
        try {
            action.run();
            return null;
        } catch (RuntimeException e) {
            return e;
        }
    }
}
