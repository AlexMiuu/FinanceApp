package com.personalfinance.sharing.dto;

import java.time.Instant;

/** A normalised monthly income in bani; null when the person has not entered one. */
public record IncomeDto(Long monthlyIncome, Instant updatedAt) {
}
