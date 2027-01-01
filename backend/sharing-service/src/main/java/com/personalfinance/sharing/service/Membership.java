package com.personalfinance.sharing.service;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import com.personalfinance.sharing.entity.PartnershipMemberEntity;

/** The caller's partnership and everyone in it. Written for any number of members (D3). */
public record Membership(UUID partnershipId, UUID self, List<PartnershipMemberEntity> members) {

    public List<UUID> memberIds() {
        return members.stream().map(PartnershipMemberEntity::getUserId).toList();
    }

    public List<UUID> others() {
        return memberIds().stream().filter(id -> !id.equals(self)).toList();
    }

    public boolean includes(UUID userId) {
        return memberIds().contains(userId);
    }

    public Map<UUID, String> names() {
        return members.stream().collect(Collectors.toUnmodifiableMap(
                PartnershipMemberEntity::getUserId, PartnershipMemberEntity::getDisplayName));
    }

    /** With two people, the other one. */
    public PartnershipMemberEntity partner() {
        return members.stream().filter(m -> !m.getUserId().equals(self)).findFirst()
                .orElseThrow(() -> new IllegalStateException("A partnership always has two members"));
    }
}
