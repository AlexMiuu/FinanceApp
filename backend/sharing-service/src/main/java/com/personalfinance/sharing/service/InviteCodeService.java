package com.personalfinance.sharing.service;

import static com.personalfinance.sharing.service.RequestGuards.requireUser;

import java.time.Clock;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.personalfinance.sharing.dto.InviteCodeDto;
import com.personalfinance.sharing.entity.InviteCodeEntity;
import com.personalfinance.sharing.repository.InviteCodeRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class InviteCodeService {

    private static final int GENERATION_ATTEMPTS = 5;

    private final InviteCodeRepository codes;
    private final Clock clock;

    /** The caller's code, made on first request. The name is refreshed so invitations say it right. */
    @Transactional
    public ResponseEntity<?> myCode(UUID userId, String name) {
        requireUser(userId);
        InviteCodeEntity code = codes.findById(userId)
                .orElseGet(() -> codes.save(new InviteCodeEntity(userId, uniqueCode(), name, clock.instant())));
        code.rename(name);
        return ResponseEntity.ok(toDto(code));
    }

    /** A new code; the old one stops working at once. Invitations already sent are unaffected. */
    @Transactional
    public ResponseEntity<?> rotate(UUID userId, String name) {
        requireUser(userId);
        InviteCodeEntity code = codes.findById(userId)
                .orElseGet(() -> new InviteCodeEntity(userId, uniqueCode(), name, clock.instant()));
        code.rotate(uniqueCode(), clock.instant());
        code.rename(name);
        return ResponseEntity.ok(toDto(codes.save(code)));
    }

    /** 50 random bits make a clash vanishingly rare; the retry is for completeness, not expectation. */
    private String uniqueCode() {
        for (int attempt = 0; attempt < GENERATION_ATTEMPTS; attempt++) {
            String candidate = InviteCodes.generate();
            if (!codes.existsByCode(candidate)) {
                return candidate;
            }
        }
        throw new IllegalStateException("Could not generate a unique invite code");
    }

    private static InviteCodeDto toDto(InviteCodeEntity code) {
        return new InviteCodeDto(InviteCodes.display(code.getCode()), code.getRotatedAt());
    }
}
