package com.personalfinance.sharing.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * {@code status}: NONE | INVITED (an invitation of mine is waiting) | ACTIVE.
 * {@code partner} and {@code since} are set only when ACTIVE.
 */
public record PartnershipDto(String status, UUID partnershipId, PersonDto partner, Instant since,
        List<InvitationDto> sentInvitations) {
}
