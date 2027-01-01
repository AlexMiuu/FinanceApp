package com.personalfinance.sharing.service;

/**
 * The split the app suggests: each person pays in proportion to their monthly income
 * (docs/shared-design.md §5), rounded to steps of 5 % so it reads as a suggestion
 * ("60 / 40"), not a calculation. Halves when either income is unknown.
 */
public final class FairSplit {

    static final int STEP_BP = 500;

    private FairSplit() {
    }

    /** The share, in basis points, for the person earning {@code mine}. */
    public static int suggestBp(Long mine, Long theirs) {
        if (!knowsBoth(mine, theirs)) {
            return SplitCalculator.WHOLE_BP / 2;
        }
        double exact = (double) SplitCalculator.WHOLE_BP * mine / (mine + theirs);
        int rounded = (int) Math.round(exact / STEP_BP) * STEP_BP;
        return Math.max(0, Math.min(SplitCalculator.WHOLE_BP, rounded));
    }

    public static boolean knowsBoth(Long mine, Long theirs) {
        return mine != null && theirs != null && mine > 0 && theirs > 0;
    }
}
