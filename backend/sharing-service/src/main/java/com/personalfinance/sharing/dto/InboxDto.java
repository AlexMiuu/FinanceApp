package com.personalfinance.sharing.dto;

import java.util.List;

/** Everything waiting on someone. {@code count} is what waits on the caller: the badge. */
public record InboxDto(List<InvitationDto> invitations, List<ProposalDto> awaitingMe,
        List<InvitationDto> sentInvitations, List<ProposalDto> awaitingPartner, int count) {
}
