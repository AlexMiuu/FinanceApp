package com.personalfinance.sharing.service;

import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import com.personalfinance.sharing.entity.ProposalEntity;

/**
 * What a proposal carries in its JSON payload, read back into types. Keys are stable: they are
 * stored in the database and shown in exports.
 * <ul>
 * <li>CREATE_EXPENSE, CHANGE_SPLIT: {@code sharesBp} = member id → basis points</li>
 * <li>SETTLE: {@code expenseIds}, {@code amount}, {@code fromUser}, {@code toUser}</li>
 * </ul>
 */
public final class ProposalPayloads {

    private ProposalPayloads() {
    }

    public static Map<String, Object> split(Map<UUID, Integer> sharesBp) {
        return Map.of("sharesBp", sharesBp.entrySet().stream()
                .collect(Collectors.toUnmodifiableMap(e -> e.getKey().toString(), Map.Entry::getValue)));
    }

    public static Map<UUID, Integer> sharesBp(ProposalEntity proposal) {
        Object raw = proposal.getPayload().get("sharesBp");
        if (!(raw instanceof Map<?, ?> map) || map.isEmpty()) {
            throw new IllegalStateException("Proposal " + proposal.getId() + " carries no split");
        }
        Map<UUID, Integer> result = new LinkedHashMap<>();
        map.forEach((member, bp) -> result.put(UUID.fromString(member.toString()), ((Number) bp).intValue()));
        return result;
    }

    public static Map<String, Object> settlement(Collection<UUID> expenseIds, long amount, UUID from, UUID to) {
        return Map.of(
                "expenseIds", expenseIds.stream().map(UUID::toString).toList(),
                "amount", amount,
                "fromUser", from.toString(),
                "toUser", to.toString());
    }

    public static List<UUID> expenseIds(ProposalEntity proposal) {
        Object raw = proposal.getPayload().get("expenseIds");
        if (!(raw instanceof Collection<?> ids)) {
            throw new IllegalStateException("Proposal " + proposal.getId() + " lists no expenses");
        }
        return ids.stream().map(id -> UUID.fromString(id.toString())).toList();
    }

    public static UUID uuid(Object value) {
        return value == null ? null : UUID.fromString(value.toString());
    }
}
