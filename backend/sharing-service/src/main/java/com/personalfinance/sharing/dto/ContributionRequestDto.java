package com.personalfinance.sharing.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/** Money the caller puts into a goal (DEPOSIT) or takes back out of it (WITHDRAWAL), in bani. */
public record ContributionRequestDto(
        @NotNull @Positive Long amount,
        @NotNull @Pattern(regexp = "DEPOSIT|WITHDRAWAL") String kind,
        @Size(max = 120) String note) {
}
