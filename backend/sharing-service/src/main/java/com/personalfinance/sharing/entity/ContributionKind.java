package com.personalfinance.sharing.entity;

public enum ContributionKind {
    DEPOSIT, WITHDRAWAL,
    /** Cancels one earlier entry by the same person; the original stays on the record. */
    REVERSAL
}
