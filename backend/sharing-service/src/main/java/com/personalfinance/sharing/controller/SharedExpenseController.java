package com.personalfinance.sharing.controller;

import java.time.LocalDate;
import java.util.UUID;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.personalfinance.sharing.dto.SharedExpenseRequestDto;
import com.personalfinance.sharing.dto.SplitChangeRequestDto;
import com.personalfinance.sharing.service.SharedExpenseService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/sharing/expenses")
public class SharedExpenseController {

    private final SharedExpenseService sharedExpenseService;

    @GetMapping
    public ResponseEntity<?> list(@AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return sharedExpenseService.list(CurrentUser.id(jwt), from, to);
    }

    /** Proposes a new shared expense; it applies once the partner accepts. */
    @PostMapping
    public ResponseEntity<?> propose(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody SharedExpenseRequestDto request) {
        return sharedExpenseService.propose(CurrentUser.id(jwt), CurrentUser.name(jwt), request);
    }

    /** Proposes removing an agreed expense; it goes once the partner accepts. */
    @PostMapping("/{id}/deletion")
    public ResponseEntity<?> proposeDeletion(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return sharedExpenseService.proposeDeletion(CurrentUser.id(jwt), CurrentUser.name(jwt), id);
    }

    /** Proposes a different split for an agreed expense; it applies once the partner accepts. */
    @PostMapping("/{id}/split")
    public ResponseEntity<?> proposeSplitChange(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
            @Valid @RequestBody SplitChangeRequestDto request) {
        return sharedExpenseService.proposeSplitChange(CurrentUser.id(jwt), CurrentUser.name(jwt), id, request);
    }

    /** Drops a declined expense, which is the payer's alone. */
    @DeleteMapping("/{id}")
    public ResponseEntity<?> removeDeclined(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return sharedExpenseService.removeDeclined(CurrentUser.id(jwt), id);
    }
}
