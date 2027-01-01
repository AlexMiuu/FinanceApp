package com.personalfinance.sharing.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** The caller's own share in basis points (0-10 000); the partner takes the rest. */
public record SplitChangeRequestDto(@NotNull @Min(0) @Max(10_000) Integer myShareBp) {
}
