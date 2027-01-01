package com.personalfinance.sharing.entity;

public enum InvitationStatus {
    PENDING, ACCEPTED, DECLINED, CANCELLED,
    /** Went unanswered past its expiry. Set lazily, the next time anyone touches it. */
    EXPIRED
}
