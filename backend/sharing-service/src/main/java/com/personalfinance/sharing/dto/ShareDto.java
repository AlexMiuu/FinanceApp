package com.personalfinance.sharing.dto;

import java.util.UUID;

public record ShareDto(UUID userId, int shareBp, long amount) {
}
