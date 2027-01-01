package com.personalfinance.expense.controller;

import java.time.LocalDate;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.personalfinance.expense.service.SharedChargeService;

import lombok.RequiredArgsConstructor;

/** The caller's part of shared expenses, to count beside their own (docs/shared-design.md D4). */
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/expenses/shared-charges")
public class SharedChargeController {

    private final SharedChargeService sharedChargeService;

    @GetMapping
    public ResponseEntity<?> list(@AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return sharedChargeService.list(CurrentUser.id(jwt), from, to);
    }
}
