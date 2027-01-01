package com.personalfinance.sharing.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/**
 * Caps how many codes one account can try: ten in ten minutes, counted whether the code was
 * right or not. Keyed on the signed-in user, which a caller cannot forge (the gateway's limiter
 * keys on an address header). In memory, per instance: it bounds guessing, it is not a ledger,
 * and with 50-bit codes guessing is already impractical.
 */
@Component
public class InvitationAttempts {

    static final int MAX_ATTEMPTS = 10;
    static final Duration WINDOW = Duration.ofMinutes(10);

    private final Map<UUID, Deque<Instant>> attempts = new ConcurrentHashMap<>();
    private final Clock clock;

    public InvitationAttempts(Clock clock) {
        this.clock = clock;
    }

    public void record(UUID userId) {
        Instant now = clock.instant();
        Deque<Instant> recent = attempts.computeIfAbsent(userId, id -> new ArrayDeque<>());
        synchronized (recent) {
            while (!recent.isEmpty() && recent.peekFirst().isBefore(now.minus(WINDOW))) {
                recent.pollFirst();
            }
            if (recent.size() >= MAX_ATTEMPTS) {
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many tries. Wait a few minutes");
            }
            recent.addLast(now);
        }
    }
}
