package com.personalfinance.sharing.service;

import static com.personalfinance.sharing.service.RequestGuards.badRequest;
import static com.personalfinance.sharing.service.RequestGuards.conflict;
import static com.personalfinance.sharing.service.RequestGuards.requireAmount;
import static com.personalfinance.sharing.service.RequestGuards.requireBody;
import static com.personalfinance.sharing.service.RequestGuards.requireFound;
import static com.personalfinance.sharing.service.RequestGuards.requireId;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.personalfinance.sharing.dto.SharedExpenseDto;
import com.personalfinance.sharing.dto.SharedExpenseRequestDto;
import com.personalfinance.sharing.dto.SplitChangeRequestDto;
import com.personalfinance.sharing.entity.CategoryKey;
import com.personalfinance.sharing.entity.ExpenseShareEntity;
import com.personalfinance.sharing.entity.ProposalEntity;
import com.personalfinance.sharing.entity.ProposalKind;
import com.personalfinance.sharing.entity.ProposalStatus;
import com.personalfinance.sharing.entity.SharedExpenseEntity;
import com.personalfinance.sharing.entity.SharedExpenseStatus;
import com.personalfinance.sharing.mapper.SharingMapper;
import com.personalfinance.sharing.repository.ExpenseShareRepository;
import com.personalfinance.sharing.repository.ProposalRepository;
import com.personalfinance.sharing.repository.SharedExpenseRepository;

import lombok.RequiredArgsConstructor;

/**
 * Shared expenses. Nothing here changes one without the partner: adding one, removing one or
 * changing its split is a proposal (docs/shared-design.md D2), answered in {@link ProposalService}.
 * A settled expense is final.
 */
@Service
@RequiredArgsConstructor
public class SharedExpenseService {

    /** What the list shows. DELETED rows exist only so proposals keep their history. */
    private static final EnumSet<SharedExpenseStatus> VISIBLE =
            EnumSet.of(SharedExpenseStatus.PROPOSED, SharedExpenseStatus.ACTIVE, SharedExpenseStatus.DECLINED);
    private static final LocalDate EARLIEST = LocalDate.of(1970, 1, 1);
    private static final LocalDate LATEST = LocalDate.of(9999, 12, 31);

    private final PartnershipService partnerships;
    private final SharedExpenseRepository expenses;
    private final ExpenseShareRepository shares;
    private final ProposalRepository proposals;
    private final ExpenseChanges expenseChanges;
    private final ProposalAnnouncer announcer;
    private final SharingMapper mapper;
    private final Clock clock;

    @Transactional(readOnly = true)
    public ResponseEntity<?> list(UUID userId, LocalDate from, LocalDate to) {
        Membership membership = partnerships.requireMembership(userId);
        if (from != null && to != null && from.isAfter(to)) {
            throw badRequest("from must not be after to");
        }
        List<SharedExpenseEntity> found = expenses.findVisible(membership.partnershipId(), VISIBLE,
                from == null ? EARLIEST : from, to == null ? LATEST : to);
        return ResponseEntity.ok(toDtos(found, membership));
    }

    /** Either person can propose one, paid by either of them, at any split. The other has to agree. */
    @Transactional
    public ResponseEntity<?> propose(UUID userId, String name, SharedExpenseRequestDto request) {
        Membership membership = partnerships.requireMembership(userId);
        requireBody(request);
        CategoryKey category = CategoryKey.fromKey(request.category())
                .orElseThrow(() -> badRequest("Unknown category"));
        UUID payer = "partner".equals(request.paidBy()) ? membership.partner().getUserId() : userId;
        Map<UUID, Integer> split = request.myShareBp() == null
                ? SplitCalculator.even(payer, membership.memberIds())
                : splitFrom(membership, request.myShareBp());
        Instant now = clock.instant();

        SharedExpenseEntity expense = expenses.save(new SharedExpenseEntity(membership.partnershipId(), payer,
                requireAmount(request.amount()), category, blankToNull(request.note()), request.occurredOn(),
                userId, now));
        ProposalEntity proposal = proposals.save(new ProposalEntity(membership.partnershipId(),
                ProposalKind.CREATE_EXPENSE, expense.getId(), ProposalPayloads.split(split), userId, name, now));

        expenseChanges.announce(expense);
        announcer.announce("created", proposal, expense, membership, userId, name);
        return ResponseEntity.status(HttpStatus.CREATED).body(toDtos(List.of(expense), membership).get(0));
    }

    /** Removing an agreed expense needs the partner's agreement too. */
    @Transactional
    public ResponseEntity<?> proposeDeletion(UUID userId, String name, UUID expenseId) {
        Membership membership = partnerships.requireMembership(userId);
        SharedExpenseEntity expense = changeable(membership, expenseId);
        ProposalEntity proposal = proposals.save(new ProposalEntity(membership.partnershipId(),
                ProposalKind.DELETE_EXPENSE, expense.getId(), Map.of(), userId, name, clock.instant()));
        announcer.announce("created", proposal, expense, membership, userId, name);
        return ResponseEntity.status(HttpStatus.CREATED).body(toDtos(List.of(expense), membership).get(0));
    }

    /** A different split for an agreed expense; it applies once the partner accepts. */
    @Transactional
    public ResponseEntity<?> proposeSplitChange(UUID userId, String name, UUID expenseId, SplitChangeRequestDto request) {
        Membership membership = partnerships.requireMembership(userId);
        requireBody(request);
        if (request.myShareBp() == null) {
            throw badRequest("myShareBp is required");
        }
        SharedExpenseEntity expense = changeable(membership, expenseId);
        Map<UUID, Integer> split = splitFrom(membership, request.myShareBp());
        Map<UUID, Integer> current = shares.findBySharedExpenseId(expense.getId()).stream()
                .collect(Collectors.toMap(ExpenseShareEntity::getUserId, ExpenseShareEntity::getShareBp));
        if (split.equals(current)) {
            throw conflict("That is already the split");
        }
        ProposalEntity proposal = proposals.save(new ProposalEntity(membership.partnershipId(),
                ProposalKind.CHANGE_SPLIT, expense.getId(), ProposalPayloads.split(split), userId, name,
                clock.instant()));
        announcer.announce("created", proposal, expense, membership, userId, name);
        return ResponseEntity.status(HttpStatus.CREATED).body(toDtos(List.of(expense), membership).get(0));
    }

    /**
     * A declined expense is the payer's own spending (docs/shared-design.md Q2); the payer
     * alone can drop it.
     */
    @Transactional
    public ResponseEntity<?> removeDeclined(UUID userId, UUID expenseId) {
        Membership membership = partnerships.requireMembership(userId);
        SharedExpenseEntity expense = visibleExpense(membership, expenseId);
        if (expense.getStatus() != SharedExpenseStatus.DECLINED || !expense.getPaidBy().equals(userId)) {
            throw conflict("Only the payer can remove a declined expense; an agreed one needs a proposal");
        }
        expense.moveTo(SharedExpenseStatus.DELETED, clock.instant());
        expenseChanges.announce(expense);
        return ResponseEntity.noContent().build();
    }

    /** Agreed, unsettled, with no other question open about it, and not part of a settle-up being asked. */
    private SharedExpenseEntity changeable(Membership membership, UUID expenseId) {
        SharedExpenseEntity expense = visibleExpense(membership, expenseId);
        if (expense.getStatus() != SharedExpenseStatus.ACTIVE) {
            throw conflict("Only an agreed expense can be changed");
        }
        if (expense.isSettled()) {
            throw conflict("A settled expense cannot change");
        }
        if (proposals.existsBySharedExpenseIdAndStatus(expense.getId(), ProposalStatus.PENDING)) {
            throw conflict("There is already an open proposal about this expense");
        }
        if (!proposals.findByPartnershipIdAndKindAndStatus(membership.partnershipId(), ProposalKind.SETTLE,
                ProposalStatus.PENDING).isEmpty()) {
            throw conflict("A settle-up is waiting for an answer. Answer it first");
        }
        return expense;
    }

    /** Two people: the caller's share and the partner's, summing to the whole. */
    private static Map<UUID, Integer> splitFrom(Membership membership, int myShareBp) {
        if (myShareBp < 0 || myShareBp > SplitCalculator.WHOLE_BP) {
            throw badRequest("myShareBp must be between 0 and 10000");
        }
        Map<UUID, Integer> split = new LinkedHashMap<>();
        split.put(membership.self(), myShareBp);
        split.put(membership.partner().getUserId(), SplitCalculator.WHOLE_BP - myShareBp);
        return split;
    }

    private SharedExpenseEntity visibleExpense(Membership membership, UUID expenseId) {
        requireId(expenseId, "Shared expense");
        return requireFound(expenses.findByIdAndPartnershipId(expenseId, membership.partnershipId())
                .filter(e -> VISIBLE.contains(e.getStatus())), "Shared expense not found");
    }

    private List<SharedExpenseDto> toDtos(List<SharedExpenseEntity> found, Membership membership) {
        List<UUID> ids = found.stream().map(SharedExpenseEntity::getId).toList();
        Map<UUID, List<ExpenseShareEntity>> sharesByExpense = ids.isEmpty() ? Map.of()
                : shares.findBySharedExpenseIdIn(ids).stream()
                        .collect(Collectors.groupingBy(ExpenseShareEntity::getSharedExpenseId));
        Map<UUID, ProposalEntity> pendingByExpense = ids.isEmpty() ? Map.of()
                : proposals.findBySharedExpenseIdInAndStatus(ids, ProposalStatus.PENDING).stream()
                        .collect(Collectors.toMap(ProposalEntity::getSharedExpenseId, Function.identity()));
        Map<UUID, String> names = membership.names();
        return found.stream()
                .map(e -> mapper.toDto(e, sharesByExpense.getOrDefault(e.getId(), List.of()),
                        pendingByExpense.get(e.getId()), names, membership.self()))
                .toList();
    }

    private static String blankToNull(String note) {
        return note == null || note.isBlank() ? null : note.trim();
    }
}
