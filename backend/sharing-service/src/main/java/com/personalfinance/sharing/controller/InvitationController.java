package com.personalfinance.sharing.controller;

import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.personalfinance.sharing.dto.SendInvitationRequestDto;
import com.personalfinance.sharing.service.InvitationService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/sharing/invitations")
public class InvitationController {

    private final InvitationService invitationService;

    @PostMapping
    public ResponseEntity<?> send(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody SendInvitationRequestDto request) {
        return invitationService.send(CurrentUser.id(jwt), CurrentUser.name(jwt), request);
    }

    @PostMapping("/{id}/accept")
    public ResponseEntity<?> accept(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return invitationService.accept(CurrentUser.id(jwt), CurrentUser.name(jwt), id);
    }

    @PostMapping("/{id}/decline")
    public ResponseEntity<?> decline(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return invitationService.decline(CurrentUser.id(jwt), CurrentUser.name(jwt), id);
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<?> cancel(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return invitationService.cancel(CurrentUser.id(jwt), id);
    }
}
