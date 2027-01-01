package com.personalfinance.notification.events;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.amqp.support.AmqpHeaders;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.stereotype.Component;

import com.personalfinance.notification.service.SharingNotificationService;

@Component
public class SharingEventListener {

    private static final Logger log = LoggerFactory.getLogger(SharingEventListener.class);

    private final SharingNotificationService sharingNotifications;

    public SharingEventListener(SharingNotificationService sharingNotifications) {
        this.sharingNotifications = sharingNotifications;
    }

    /** Caught, not rethrown, for the same no-DLQ reason as every other listener here. */
    @RabbitListener(queues = EventsConfig.SHARING_QUEUE)
    public void onSharingEvent(Events.SharingEvent event, @Header(AmqpHeaders.RECEIVED_ROUTING_KEY) String routingKey) {
        try {
            sharingNotifications.record(routingKey, event);
        } catch (Exception e) {
            log.error("Failed to record sharing notification for {}", routingKey, e);
        }
    }
}
