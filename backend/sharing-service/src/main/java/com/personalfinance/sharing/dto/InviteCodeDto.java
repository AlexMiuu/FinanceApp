package com.personalfinance.sharing.dto;

import java.time.Instant;

/** {@code code} is shown grouped for reading aloud ("7K2QF-M9XRT"); any grouping or case is accepted back. */
public record InviteCodeDto(String code, Instant rotatedAt) {
}
