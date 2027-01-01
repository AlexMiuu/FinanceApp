package com.personalfinance.sharing.controller;

import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.personalfinance.sharing.service.ProposalService;

import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/sharing/proposals")
public class ProposalController {

    private final ProposalService proposalService;

    @PostMapping("/{id}/accept")
    public ResponseEntity<?> accept(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return proposalService.accept(CurrentUser.id(jwt), CurrentUser.name(jwt), id);
    }

    @PostMapping("/{id}/decline")
    public ResponseEntity<?> decline(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return proposalService.decline(CurrentUser.id(jwt), CurrentUser.name(jwt), id);
    }

    @PostMapping("/{id}/withdraw")
    public ResponseEntity<?> withdraw(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return proposalService.withdraw(CurrentUser.id(jwt), CurrentUser.name(jwt), id);
    }
}
