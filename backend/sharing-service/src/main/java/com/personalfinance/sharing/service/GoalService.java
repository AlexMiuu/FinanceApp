package com.personalfinance.sharing.service;

import static com.personalfinance.sharing.service.RequestGuards.badRequest;
import static com.personalfinance.sharing.service.RequestGuards.conflict;
import static com.personalfinance.sharing.service.RequestGuards.forbidden;
import static com.personalfinance.sharing.service.RequestGuards.requireAmount;
import static com.personalfinance.sharing.service.RequestGuards.requireBody;
import static com.personalfinance.sharing.service.RequestGuards.requireFound;
import static com.personalfinance.sharing.service.RequestGuards.requireId;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.personalfinance.sharing.dto.ContributionDto;
import com.personalfinance.sharing.dto.ContributionRequestDto;
import com.personalfinance.sharing.dto.PersonDto;
import com.personalfinance.sharing.dto.SharedGoalDto;
import com.personalfinance.sharing.dto.SharedGoalRequestDto;
import com.personalfinance.sharing.entity.ContributionKind;
import com.personalfinance.sharing.entity.GoalContributionEntity;
import com.personalfinance.sharing.entity.ProposalEntity;
import com.personalfinance.sharing.entity.ProposalKind;
import com.personalfinance.sharing.entity.ProposalStatus;
import com.personalfinance.sharing.entity.SharedGoalEntity;
import com.personalfinance.sharing.entity.SharedGoalStatus;
import com.personalfinance.sharing.events.Events;
import com.personalfinance.sharing.mapper.SharingMapper;
import com.personalfinance.sharing.repository.GoalContributionRepository;
import com.personalfinance.sharing.repository.ProposalRepository;
import com.personalfinance.sharing.repository.SharedGoalRepository;

import lombok.RequiredArgsConstructor;

/**
 * Shared goals (docs/shared-design.md §4). Starting and closing one is a proposal the partner
 * agrees to; money in and out is each person's own, so it is logged at once without asking,
 * and both see every line. Nothing in the log is ever edited: a mistake is reversed.
 */
@Service
@RequiredArgsConstructor
public class GoalService {

    private static final EnumSet<SharedGoalStatus> LISTED =
            EnumSet.of(SharedGoalStatus.PROPOSED, SharedGoalStatus.ACTIVE, SharedGoalStatus.CLOSED);
    /** Periods are read in Romanian local time: the app's users and its other services live there. */
    static final ZoneId ZONE = ZoneId.of("Europe/Bucharest");
    /** A year and a little: the widest period the log offers, with room for a week that straddles it. */
    private static final int MAX_RANGE_DAYS = 400;

    private final PartnershipService partnerships;
    private final SharedGoalRepository goals;
    private final GoalContributionRepository contributions;
    private final ProposalRepository proposals;
    private final ProposalAnnouncer announcer;
    private final SharingMapper mapper;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    @Transactional(readOnly = true)
    public ResponseEntity<?> list(UUID userId) {
        Membership membership = partnerships.requireMembership(userId);
        List<SharedGoalEntity> found = goals.findByPartnershipIdAndStatusInOrderByCreatedAtAsc(
                membership.partnershipId(), LISTED);
        return ResponseEntity.ok(toDtos(found, membership));
    }

    @Transactional
    public ResponseEntity<?> propose(UUID userId, String name, SharedGoalRequestDto request) {
        Membership membership = partnerships.requireMembership(userId);
        requireBody(request);
        String goalName = request.name() == null ? "" : request.name().trim();
        if (goalName.isEmpty()) {
            throw badRequest("Give the goal a name");
        }
        Instant now = clock.instant();
        SharedGoalEntity goal = goals.save(new SharedGoalEntity(membership.partnershipId(), goalName,
                requireAmount(request.target()), userId, now));
        ProposalEntity proposal = proposals.save(ProposalEntity.aboutGoal(membership.partnershipId(),
                ProposalKind.CREATE_GOAL, goal.getId(), Map.of("name", goalName, "target", goal.getTarget()),
                userId, name, now));
        announcer.announce("created", proposal, null, goal, membership, userId, name);
        return ResponseEntity.status(HttpStatus.CREATED).body(toDtos(List.of(goal), membership).get(0));
    }

    /** Finished, or given up on. The log stays readable after. */
    @Transactional
    public ResponseEntity<?> proposeClose(UUID userId, String name, UUID goalId) {
        Membership membership = partnerships.requireMembership(userId);
        SharedGoalEntity goal = activeGoal(membership, goalId);
        if (proposals.existsBySharedGoalIdAndStatus(goal.getId(), ProposalStatus.PENDING)) {
            throw conflict("There is already an open proposal about this goal");
        }
        ProposalEntity proposal = proposals.save(ProposalEntity.aboutGoal(membership.partnershipId(),
                ProposalKind.CLOSE_GOAL, goal.getId(), Map.of(), userId, name, clock.instant()));
        announcer.announce("created", proposal, null, goal, membership, userId, name);
        return ResponseEntity.status(HttpStatus.CREATED).body(toDtos(List.of(goal), membership).get(0));
    }

    /**
     * The caller's own money, in or out. Taking out is capped at what the caller has put in: the
     * partner's part is theirs.
     */
    @Transactional
    public ResponseEntity<?> contribute(UUID userId, String name, UUID goalId, ContributionRequestDto request) {
        Membership membership = partnerships.requireMembership(userId);
        requireBody(request);
        requireId(goalId, "Goal");
        SharedGoalEntity goal = requireFound(goals.findForContribution(goalId, membership.partnershipId()),
                "Goal not found");
        requireOpenForMoney(goal);
        long amount = requireAmount(request.amount());
        ContributionKind kind = ContributionKind.valueOf(request.kind());
        if (kind == ContributionKind.WITHDRAWAL) {
            long mine = ContributionMath.netsByPerson(contributions.findByGoalIdOrderByCreatedAtAsc(goal.getId()))
                    .getOrDefault(userId, 0L);
            if (amount > mine) {
                throw conflict("You can take out at most what you put in");
            }
        }
        GoalContributionEntity entry = contributions.save(new GoalContributionEntity(goal.getId(),
                membership.partnershipId(), userId, kind, amount, null, blankToNull(request.note()), clock.instant()));
        announce(entry, null, goal, membership, name);
        return ResponseEntity.status(HttpStatus.CREATED).body(toDtos(List.of(goal), membership).get(0));
    }

    /** Cancels one of the caller's own entries. The entry stays on the record, marked reversed. */
    @Transactional
    public ResponseEntity<?> reverse(UUID userId, String name, UUID goalId, UUID contributionId) {
        Membership membership = partnerships.requireMembership(userId);
        requireId(goalId, "Goal");
        requireId(contributionId, "Contribution");
        SharedGoalEntity goal = requireFound(goals.findForContribution(goalId, membership.partnershipId()),
                "Goal not found");
        requireOpenForMoney(goal);
        List<GoalContributionEntity> log = contributions.findByGoalIdOrderByCreatedAtAsc(goal.getId());
        GoalContributionEntity original = requireFound(log.stream()
                .filter(e -> e.getId().equals(contributionId)).findFirst(), "Entry not found");
        if (!original.getUserId().equals(userId)) {
            throw forbidden("Only the person who wrote an entry can reverse it");
        }
        if (original.getKind() == ContributionKind.REVERSAL) {
            throw conflict("A reversal cannot itself be reversed");
        }
        if (ContributionMath.reversedIds(log).contains(original.getId())) {
            throw conflict("That entry is already reversed");
        }
        long mine = ContributionMath.netsByPerson(log).getOrDefault(userId, 0L);
        if (original.getKind() == ContributionKind.DEPOSIT && mine - original.getAmount() < 0) {
            throw conflict("You have already taken that money out");
        }
        GoalContributionEntity reversal = contributions.save(new GoalContributionEntity(goal.getId(),
                membership.partnershipId(), userId, ContributionKind.REVERSAL, original.getAmount(), original.getId(),
                null, clock.instant()));
        announce(reversal, original, goal, membership, name);
        return ResponseEntity.status(HttpStatus.CREATED).body(toDtos(List.of(goal), membership).get(0));
    }

    /**
     * The log for a period, newest first, across every goal the two ever had (closed ones
     * included) or for one. {@code from} inclusive, {@code to} exclusive, as local dates; the
     * client picks the week, month or year and draws it.
     */
    @Transactional(readOnly = true)
    public ResponseEntity<?> log(UUID userId, LocalDate from, LocalDate to, UUID goalId) {
        Membership membership = partnerships.requireMembership(userId);
        if (from == null || to == null) {
            throw badRequest("from and to are required");
        }
        if (!from.isBefore(to)) {
            throw badRequest("from must be before to");
        }
        if (from.plusDays(MAX_RANGE_DAYS).isBefore(to)) {
            throw badRequest("Ask for a year at most");
        }
        List<SharedGoalEntity> all = goals.findByPartnershipIdOrderByCreatedAtAsc(membership.partnershipId());
        Map<UUID, SharedGoalEntity> goalsById = all.stream()
                .collect(Collectors.toMap(SharedGoalEntity::getId, Function.identity()));
        if (goalId != null && !goalsById.containsKey(goalId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Goal not found");
        }

        // Signed amounts and reversal marks need every entry, not only the period's: a reversal in
        // this period may cancel an entry from an earlier one.
        List<GoalContributionEntity> everything = contributions.findByPartnershipIdOrderByCreatedAtDesc(
                membership.partnershipId());
        Map<UUID, Long> signed = ContributionMath.signedAmounts(everything);
        Set<UUID> reversed = ContributionMath.reversedIds(everything);
        Instant start = from.atStartOfDay(ZONE).toInstant();
        Instant end = to.atStartOfDay(ZONE).toInstant();
        Map<UUID, String> names = membership.names();

        List<ContributionDto> entries = everything.stream()
                .filter(e -> !e.getCreatedAt().isBefore(start) && e.getCreatedAt().isBefore(end))
                .filter(e -> goalId == null || e.getGoalId().equals(goalId))
                .map(e -> new ContributionDto(e.getId(), e.getGoalId(), goalsById.get(e.getGoalId()).getName(),
                        new PersonDto(e.getUserId(), names.getOrDefault(e.getUserId(), "")),
                        e.getUserId().equals(userId), e.getKind().name(), e.getAmount(), signed.get(e.getId()),
                        e.getReversesId(), reversed.contains(e.getId()), e.getNote(), e.getCreatedAt()))
                .toList();
        return ResponseEntity.ok(entries);
    }

    private SharedGoalEntity activeGoal(Membership membership, UUID goalId) {
        requireId(goalId, "Goal");
        SharedGoalEntity goal = requireFound(goals.findByIdAndPartnershipId(goalId, membership.partnershipId()),
                "Goal not found");
        if (goal.getStatus() != SharedGoalStatus.ACTIVE) {
            throw conflict("Only an agreed, open goal can change");
        }
        return goal;
    }

    private void requireOpenForMoney(SharedGoalEntity goal) {
        if (goal.getStatus() != SharedGoalStatus.ACTIVE) {
            throw conflict("Money goes in and out of agreed, open goals only");
        }
        if (proposals.existsBySharedGoalIdAndStatus(goal.getId(), ProposalStatus.PENDING)) {
            throw conflict("Closing this goal is waiting for an answer. Answer it first");
        }
    }

    private List<SharedGoalDto> toDtos(List<SharedGoalEntity> found, Membership membership) {
        List<UUID> ids = found.stream().map(SharedGoalEntity::getId).toList();
        Map<UUID, List<GoalContributionEntity>> logByGoal = ids.isEmpty() ? Map.of()
                : contributions.findByGoalIdIn(ids).stream()
                        .collect(Collectors.groupingBy(GoalContributionEntity::getGoalId));
        Map<UUID, ProposalEntity> pendingByGoal = ids.isEmpty() ? Map.of()
                : proposals.findBySharedGoalIdInAndStatus(ids, ProposalStatus.PENDING).stream()
                        .collect(Collectors.toMap(ProposalEntity::getSharedGoalId, Function.identity()));
        UUID self = membership.self();
        return found.stream().map(goal -> {
            Map<UUID, Long> nets = ContributionMath.netsByPerson(logByGoal.getOrDefault(goal.getId(), List.of()));
            long mine = nets.getOrDefault(self, 0L);
            long saved = nets.values().stream().mapToLong(Long::longValue).sum();
            ProposalEntity pending = pendingByGoal.get(goal.getId());
            return new SharedGoalDto(goal.getId(), goal.getName(), goal.getTarget(), goal.getStatus().name(),
                    goal.getCreatedBy().equals(self), saved, mine, saved - mine,
                    pending == null ? null : mapper.toDto(pending, null, goal, self),
                    goal.getCreatedAt(), goal.getClosedAt());
        }).toList();
    }

    private void announce(GoalContributionEntity entry, GoalContributionEntity reversedEntry, SharedGoalEntity goal,
            Membership membership, String actorName) {
        events.publishEvent(new Events.ContributionEvent(entry.getId(), membership.partnershipId(), goal.getId(),
                goal.getName(), entry.getKind().name(),
                reversedEntry == null ? null : reversedEntry.getKind().name(), entry.getAmount(), entry.getUserId(),
                actorName, membership.others(), clock.instant()));
    }

    private static String blankToNull(String note) {
        return note == null || note.isBlank() ? null : note.trim();
    }
}
