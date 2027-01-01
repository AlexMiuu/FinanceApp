package com.personalfinance.sharing.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/**
 * A new shared expense, proposed to the partner.
 * {@code paidBy}: me | partner. {@code category}: food | transport | home | fun | health | other.
 * {@code myShareBp}: the proposer's own share in basis points; absent means halves. The app
 * offers the income-based suggestion (GET /split-suggestion) but never fills it in by itself.
 */
public record SharedExpenseRequestDto(
        @NotNull @Positive Long amount,
        @NotBlank String category,
        @Size(max = 200) String note,
        @NotNull LocalDate occurredOn,
        @NotNull @Pattern(regexp = "me|partner") String paidBy,
        @Min(0) @Max(10_000) Integer myShareBp) {

    /** The shape used before splits were configurable: halves. */
    public SharedExpenseRequestDto(Long amount, String category, String note, LocalDate occurredOn, String paidBy) {
        this(amount, category, note, occurredOn, paidBy, null);
    }
}
