package com.personalfinance.expense.dto;

import java.time.LocalDate;
import java.util.UUID;

/**
 * A shared expense as it counts against the caller's day: {@code amount} is the caller's part
 * (the whole of it while the caller's own proposal waits for an answer, or once it was declined).
 * {@code status}: PROPOSED | ACTIVE | DECLINED. Details and answers live in sharing-service.
 */
public record SharedChargeDto(UUID sharedExpenseId, long amount, String category, String note,
        LocalDate occurredOn, String status) {
}
