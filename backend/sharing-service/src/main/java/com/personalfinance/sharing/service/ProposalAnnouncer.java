package com.personalfinance.sharing.service;

import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

import com.personalfinance.sharing.entity.ProposalEntity;
import com.personalfinance.sharing.entity.ProposalKind;
import com.personalfinance.sharing.entity.SharedExpenseEntity;
import com.personalfinance.sharing.entity.SharedGoalEntity;
import com.personalfinance.sharing.events.Events;

import lombok.RequiredArgsConstructor;

/** Publishes a proposal's life (created, accepted, declined, withdrawn) to everyone but the person acting. */
@Component
@RequiredArgsConstructor
public class ProposalAnnouncer {

    private final ApplicationEventPublisher events;
    private final Clock clock;

    public void announce(String type, ProposalEntity proposal, SharedExpenseEntity expense, Membership membership,
            UUID actor, String actorName) {
        announce(type, proposal, expense, null, membership, actor, actorName);
    }

    /** For a goal proposal, the goal's target travels as the amount and its name as the note. */
    public void announce(String type, ProposalEntity proposal, SharedExpenseEntity expense, SharedGoalEntity goal,
            Membership membership, UUID actor, String actorName) {
        List<UUID> recipients = membership.memberIds().stream().filter(m -> !m.equals(actor)).toList();
        Map<String, Object> payload = proposal.getPayload();
        boolean settle = proposal.getKind() == ProposalKind.SETTLE;
        Long amount = settle ? number(payload.get("amount"))
                : goal != null ? Long.valueOf(goal.getTarget())
                : expense == null ? null : expense.getAmount();
        String note = goal != null ? goal.getName() : expense == null ? null : expense.getNote();
        Integer proposerShare = proposal.getKind() == ProposalKind.CREATE_EXPENSE
                || proposal.getKind() == ProposalKind.CHANGE_SPLIT
                        ? ProposalPayloads.sharesBp(proposal).get(proposal.getProposedBy())
                        : null;
        events.publishEvent(new Events.ProposalEvent(type, proposal.getId(), membership.partnershipId(),
                proposal.getKind().name(), actor, actorName, recipients,
                expense == null ? null : expense.getId(), amount, note,
                proposerShare,
                settle ? ProposalPayloads.uuid(payload.get("fromUser")) : null,
                settle ? ProposalPayloads.uuid(payload.get("toUser")) : null,
                clock.instant()));
    }

    private static Long number(Object value) {
        return value instanceof Number n ? n.longValue() : null;
    }
}
