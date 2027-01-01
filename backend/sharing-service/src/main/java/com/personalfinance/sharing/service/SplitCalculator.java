package com.personalfinance.sharing.service;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Turns an agreed split (basis points per member) into amounts in bani.
 *
 * Every member other than the payer gets {@code floor(amount × bp / 10 000)}; the payer
 * takes what is left, so the odd bani go to whoever paid (the handoff's rule for halves,
 * generalised to any split and any number of members).
 */
public final class SplitCalculator {

    public static final int WHOLE_BP = 10_000;

    private SplitCalculator() {
    }

    public static Map<UUID, Long> amounts(long amount, UUID payer, Map<UUID, Integer> sharesBp) {
        if (amount <= 0) {
            throw new IllegalArgumentException("amount must be positive");
        }
        if (!sharesBp.containsKey(payer)) {
            throw new IllegalArgumentException("the payer must be one of the members");
        }
        int total = sharesBp.values().stream().mapToInt(Integer::intValue).sum();
        if (total != WHOLE_BP || sharesBp.values().stream().anyMatch(bp -> bp < 0)) {
            throw new IllegalArgumentException("shares must be non-negative and add up to 10 000 basis points");
        }
        Map<UUID, Long> result = new LinkedHashMap<>();
        long assigned = 0;
        for (Map.Entry<UUID, Integer> share : sharesBp.entrySet()) {
            if (share.getKey().equals(payer)) {
                continue;
            }
            long part = Math.multiplyExact(amount, share.getValue()) / WHOLE_BP;
            result.put(share.getKey(), part);
            assigned += part;
        }
        result.put(payer, amount - assigned);
        return result;
    }

    /** An even split between the members. The payer absorbs any basis point that does not divide. */
    public static Map<UUID, Integer> even(UUID payer, Iterable<UUID> members) {
        Map<UUID, Integer> shares = new LinkedHashMap<>();
        members.forEach(member -> shares.put(member, 0));
        if (!shares.containsKey(payer)) {
            throw new IllegalArgumentException("the payer must be one of the members");
        }
        int each = WHOLE_BP / shares.size();
        shares.replaceAll((member, bp) -> each);
        shares.put(payer, WHOLE_BP - each * (shares.size() - 1));
        return shares;
    }
}
