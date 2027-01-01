package com.personalfinance.expense.service;

import static com.personalfinance.expense.service.RequestGuards.requireUser;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.personalfinance.expense.dto.SharedChargeDto;
import com.personalfinance.expense.entity.SharedChargeEntity;
import com.personalfinance.expense.entity.SharedExpenseVersionEntity;
import com.personalfinance.expense.events.Events;
import com.personalfinance.expense.repository.SharedChargeRepository;
import com.personalfinance.expense.repository.SharedExpenseVersionRepository;

import lombok.RequiredArgsConstructor;

/**
 * Shared expenses as they count against each person's own day, kept from sharing-service's
 * events (docs/shared-design.md §10). Each event is the whole picture of one expense, so
 * applying it replaces what was held; the version makes a late, older picture a no-op.
 */
@Service
@RequiredArgsConstructor
public class SharedChargeService {

    private static final LocalDate EARLIEST = LocalDate.of(1970, 1, 1);
    private static final LocalDate LATEST = LocalDate.of(9999, 12, 31);

    private final SharedChargeRepository charges;
    private final SharedExpenseVersionRepository versions;

    @Transactional
    public void apply(Events.SharedExpenseChanged event) {
        if (event == null || event.sharedExpenseId() == null || event.partnershipId() == null) {
            return;
        }
        SharedExpenseVersionEntity seen = versions.findById(event.sharedExpenseId()).orElse(null);
        if (seen != null && seen.getVersion() >= event.version()) {
            return;
        }
        if (seen == null) {
            versions.save(new SharedExpenseVersionEntity(event.sharedExpenseId(), event.partnershipId(),
                    event.version()));
        } else {
            seen.advanceTo(event.version());
        }

        charges.deleteBySharedExpenseId(event.sharedExpenseId());
        if (event.charges() == null) {
            return;
        }
        event.charges().stream()
                .filter(charge -> charge.userId() != null && charge.amount() > 0)
                .forEach(charge -> charges.save(new SharedChargeEntity(event.sharedExpenseId(),
                        event.partnershipId(), charge.userId(), charge.amount(), event.categoryKey(), event.note(),
                        event.occurredOn(), event.status())));
    }

    /** The partnership is gone, and with it everything it shared (D5), for both people. */
    @Transactional
    public void endPartnership(UUID partnershipId) {
        if (partnershipId == null) {
            return;
        }
        charges.deleteByPartnershipId(partnershipId);
        versions.deleteByPartnershipId(partnershipId);
    }

    @Transactional(readOnly = true)
    public ResponseEntity<?> list(UUID userId, LocalDate from, LocalDate to) {
        requireUser(userId);
        if (from != null && to != null && from.isAfter(to)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "from must not be after to");
        }
        return ResponseEntity.ok(toDtos(charges.findByUserIdAndOccurredOnBetweenOrderByOccurredOnDesc(userId,
                from == null ? EARLIEST : from, to == null ? LATEST : to)));
    }

    public List<SharedChargeDto> exportFor(UUID userId) {
        return toDtos(charges.findByUserIdOrderByOccurredOnDesc(userId));
    }

    public void eraseFor(UUID userId) {
        charges.deleteByUserId(userId);
    }

    private static List<SharedChargeDto> toDtos(List<SharedChargeEntity> found) {
        return found.stream()
                .map(c -> new SharedChargeDto(c.getSharedExpenseId(), c.getAmount(), c.getCategoryKey(), c.getNote(),
                        c.getOccurredOn(), c.getStatus()))
                .toList();
    }
}
