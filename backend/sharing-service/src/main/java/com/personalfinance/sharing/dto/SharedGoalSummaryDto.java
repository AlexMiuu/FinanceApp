package com.personalfinance.sharing.dto;

import java.util.UUID;

public record SharedGoalSummaryDto(UUID id, String name, long target) {
}
