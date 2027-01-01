package com.personalfinance.sharing.entity;

public enum SharedGoalStatus {
    /** Waiting for the partner to agree to it. */
    PROPOSED,
    /** Agreed: both can put money in and take their own out. */
    ACTIVE,
    DECLINED,
    WITHDRAWN,
    /** Finished or given up, with both people's agreement. Its log stays readable. */
    CLOSED
}
