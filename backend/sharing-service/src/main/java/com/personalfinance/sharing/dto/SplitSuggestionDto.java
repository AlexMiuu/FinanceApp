package com.personalfinance.sharing.dto;

/**
 * The suggested split, from the caller's side. {@code basis}: INCOME (in proportion to the two
 * monthly incomes) or EQUAL (halves, because at least one income is missing).
 */
public record SplitSuggestionDto(int myShareBp, int partnerShareBp, String basis) {
}
