package com.personalfinance.sharing.dto;

import java.time.LocalDate;
import java.util.UUID;

public record SharedExpenseSummaryDto(UUID id, long amount, String category, String note, LocalDate occurredOn,
        boolean paidByMe) {
}
