package com.personalfinance.sharing.entity;

public enum SharedExpenseStatus {
    /** Waiting for the partner's answer. */
    PROPOSED,
    /** Agreed by both; its shares apply. */
    ACTIVE,
    /** The partner said no. It stays with the payer as their own spending, if the payer proposed it. */
    DECLINED,
    /** Withdrawn, or removed with both people's agreement. Kept only so proposals keep their history. */
    DELETED
}
