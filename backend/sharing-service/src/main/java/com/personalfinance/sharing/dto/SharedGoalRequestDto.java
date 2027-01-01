package com.personalfinance.sharing.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/** A goal to save for together. {@code target} in bani. */
public record SharedGoalRequestDto(@NotBlank @Size(max = 60) String name, @NotNull @Positive Long target) {
}
