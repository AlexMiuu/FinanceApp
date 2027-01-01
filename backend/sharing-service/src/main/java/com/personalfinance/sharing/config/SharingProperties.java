package com.personalfinance.sharing.config;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

@ConfigurationProperties(prefix = "sharing")
public record SharingProperties(
        @DefaultValue("P14D") Duration invitationTtl,
        @DefaultValue("3") int maxDeclinedInvitations) {
}
