package com.personalfinance.sharing.service;

import java.security.SecureRandom;
import java.util.Locale;

/**
 * Invite codes: 10 characters of Crockford base32 (50 bits), so guessing one is impractical
 * and the gateway's rate limit makes trying pointless. Shown as two groups of five; read back
 * in any case, with or without the dash, and with the look-alikes Crockford folds (I, L → 1; O → 0).
 */
public final class InviteCodes {

    public static final int LENGTH = 10;
    private static final String ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
    private static final SecureRandom RANDOM = new SecureRandom();

    private InviteCodes() {
    }

    public static String generate() {
        StringBuilder code = new StringBuilder(LENGTH);
        for (int i = 0; i < LENGTH; i++) {
            code.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
        }
        return code.toString();
    }

    /** The stored form of whatever was typed; empty when it cannot be a code. */
    public static String normalize(String typed) {
        if (typed == null) {
            return "";
        }
        String folded = typed.toUpperCase(Locale.ROOT)
                .replaceAll("[^0-9A-Z]", "")
                .replace('I', '1').replace('L', '1').replace('O', '0');
        return folded.length() == LENGTH && folded.chars().allMatch(c -> ALPHABET.indexOf(c) >= 0) ? folded : "";
    }

    public static String display(String stored) {
        return stored.substring(0, LENGTH / 2) + "-" + stored.substring(LENGTH / 2);
    }
}
