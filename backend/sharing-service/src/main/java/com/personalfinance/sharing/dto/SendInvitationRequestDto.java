package com.personalfinance.sharing.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SendInvitationRequestDto(@NotBlank @Size(max = 32) String code) {
}
