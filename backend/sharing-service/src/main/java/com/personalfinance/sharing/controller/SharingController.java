package com.personalfinance.sharing.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.personalfinance.sharing.service.InboxService;
import com.personalfinance.sharing.service.IncomeService;
import com.personalfinance.sharing.service.SettlementService;
import com.personalfinance.sharing.service.InviteCodeService;
import com.personalfinance.sharing.service.PartnershipService;
import com.personalfinance.sharing.service.PrivacyService;

import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/sharing")
public class SharingController {

    private final InviteCodeService inviteCodeService;
    private final PartnershipService partnershipService;
    private final InboxService inboxService;
    private final IncomeService incomeService;
    private final SettlementService settlementService;
    private final PrivacyService privacyService;

    @GetMapping("/code")
    public ResponseEntity<?> myCode(@AuthenticationPrincipal Jwt jwt) {
        return inviteCodeService.myCode(CurrentUser.id(jwt), CurrentUser.name(jwt));
    }

    @PostMapping("/code/rotate")
    public ResponseEntity<?> rotateCode(@AuthenticationPrincipal Jwt jwt) {
        return inviteCodeService.rotate(CurrentUser.id(jwt), CurrentUser.name(jwt));
    }

    @GetMapping("/partnership")
    public ResponseEntity<?> partnership(@AuthenticationPrincipal Jwt jwt) {
        return partnershipService.view(CurrentUser.id(jwt));
    }

    @DeleteMapping("/partnership")
    public ResponseEntity<?> leave(@AuthenticationPrincipal Jwt jwt) {
        return partnershipService.leave(CurrentUser.id(jwt), CurrentUser.name(jwt));
    }

    /** D6: the partner's monthly income total, beside the caller's own. */
    @GetMapping("/incomes")
    public ResponseEntity<?> incomes(@AuthenticationPrincipal Jwt jwt) {
        return incomeService.incomes(CurrentUser.id(jwt));
    }

    /** D7: a fair split from the two incomes. A suggestion to show, never applied by itself. */
    @GetMapping("/split-suggestion")
    public ResponseEntity<?> splitSuggestion(@AuthenticationPrincipal Jwt jwt) {
        return incomeService.suggestion(CurrentUser.id(jwt));
    }

    @GetMapping("/balance")
    public ResponseEntity<?> balance(@AuthenticationPrincipal Jwt jwt) {
        return settlementService.balance(CurrentUser.id(jwt));
    }

    /** Proposes settling everything agreed and unsettled; it applies once the partner accepts. */
    @PostMapping("/settlements")
    public ResponseEntity<?> proposeSettlement(@AuthenticationPrincipal Jwt jwt) {
        return settlementService.propose(CurrentUser.id(jwt), CurrentUser.name(jwt));
    }

    @GetMapping("/inbox")
    public ResponseEntity<?> inbox(@AuthenticationPrincipal Jwt jwt) {
        return inboxService.inbox(CurrentUser.id(jwt));
    }

    /** GDPR Art. 20 export of this service's data classes (docs/records-of-processing.md). */
    @GetMapping("/export/me")
    public ResponseEntity<?> exportMyData(@AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(privacyService.exportUserData(CurrentUser.id(jwt)));
    }
}
