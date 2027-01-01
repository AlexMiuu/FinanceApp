package com.personalfinance.sharing.events;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Relays domain events to RabbitMQ after the owning transaction commits, so consumers
 * never see an event for a rolled-back write. Best-effort, like every other service's
 * relay: the database stays the source of truth (the inbox endpoint lists everything
 * pending), so a lost event only loses the notification.
 */
@Component
public class EventRelay {

    private static final Logger log = LoggerFactory.getLogger(EventRelay.class);

    private final RabbitTemplate rabbitTemplate;

    public EventRelay(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    @TransactionalEventListener
    public void relay(Events.DomainEvent event) {
        try {
            rabbitTemplate.convertAndSend(EventsConfig.EXCHANGE, event.routingKey(), event);
        } catch (Exception e) {
            log.error("Failed to publish {}", event.routingKey(), e);
        }
    }
}
