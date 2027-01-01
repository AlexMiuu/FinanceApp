package com.personalfinance.user.events;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import com.personalfinance.user.config.EventsConfig;

import lombok.RequiredArgsConstructor;

/**
 * When two people start sharing, announce both incomes again. sharing-service keeps income only
 * for people in a partnership (their partner may see it, and the fair split is built on it), and
 * income.updated otherwise fires only when income is edited, so without this a partner who set
 * theirs up long ago would show none (docs/shared-design.md §5).
 */
@Component
@RequiredArgsConstructor
public class PartneredListener {

    private static final Logger log = LoggerFactory.getLogger(PartneredListener.class);

    /** The part of sharing-service's sharing.invitation.accepted payload this needs. */
    public record InvitationAccepted(UUID invitationId, UUID actorId, List<UUID> recipients, Instant occurredAt) {
    }

    private final IncomeEventPublisher incomeEvents;

    /** Caught, not rethrown: with no DLQ a failure would redeliver forever and block the queue. */
    @RabbitListener(queues = EventsConfig.PARTNERED_QUEUE)
    public void onPartnered(InvitationAccepted event) {
        if (event == null) {
            return;
        }
        Stream.concat(Stream.ofNullable(event.actorId()),
                        event.recipients() == null ? Stream.empty() : event.recipients().stream())
                .distinct()
                .forEach(userId -> {
                    try {
                        incomeEvents.publishFor(userId);
                    } catch (RuntimeException e) {
                        log.error("Could not announce income for {} after partnering", userId, e);
                    }
                });
    }
}
