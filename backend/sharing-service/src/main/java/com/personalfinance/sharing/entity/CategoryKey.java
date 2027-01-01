package com.personalfinance.sharing.entity;

import java.util.Arrays;
import java.util.Locale;
import java.util.Optional;

/** The app's six fixed categories. Stored as the lower-case key; labels are UI copy. */
public enum CategoryKey {
    FOOD, TRANSPORT, HOME, FUN, HEALTH, OTHER;

    public String key() {
        return name().toLowerCase(Locale.ROOT);
    }

    public static Optional<CategoryKey> fromKey(String key) {
        return Arrays.stream(values()).filter(candidate -> candidate.key().equals(key)).findFirst();
    }
}
