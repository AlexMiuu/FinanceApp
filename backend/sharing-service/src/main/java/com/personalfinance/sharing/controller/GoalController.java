package com.personalfinance.sharing.controller;

import java.time.LocalDate;
import java.util.UUID;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.personalfinance.sharing.dto.ContributionRequestDto;
import com.personalfinance.sharing.dto.SharedGoalRequestDto;
import com.personalfinance.sharing.service.GoalService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/sharing")
public class GoalController {

    private final GoalService goalService;

    @GetMapping("/goals")
    public ResponseEntity<?> list(@AuthenticationPrincipal Jwt jwt) {
        return goalService.list(CurrentUser.id(jwt));
    }

    /** Proposes a goal to save for together; it opens once the partner accepts. */
    @PostMapping("/goals")
    public ResponseEntity<?> propose(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody SharedGoalRequestDto request) {
        return goalService.propose(CurrentUser.id(jwt), CurrentUser.name(jwt), request);
    }

    @PostMapping("/goals/{id}/close")
    public ResponseEntity<?> proposeClose(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return goalService.proposeClose(CurrentUser.id(jwt), CurrentUser.name(jwt), id);
    }

    /** The caller's own money in or out, logged at once. */
    @PostMapping("/goals/{id}/contributions")
    public ResponseEntity<?> contribute(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
            @Valid @RequestBody ContributionRequestDto request) {
        return goalService.contribute(CurrentUser.id(jwt), CurrentUser.name(jwt), id, request);
    }

    @PostMapping("/goals/{id}/contributions/{contributionId}/reverse")
    public ResponseEntity<?> reverse(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
            @PathVariable UUID contributionId) {
        return goalService.reverse(CurrentUser.id(jwt), CurrentUser.name(jwt), id, contributionId);
    }

    /** The contribution log for [from, to) in local dates, optionally for one goal. */
    @GetMapping("/contributions")
    public ResponseEntity<?> log(@AuthenticationPrincipal Jwt jwt,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) UUID goalId) {
        return goalService.log(CurrentUser.id(jwt), from, to, goalId);
    }
}
