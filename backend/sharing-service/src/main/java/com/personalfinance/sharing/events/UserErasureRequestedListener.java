package com.personalfinance.sharing.events;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import com.personalfinance.sharing.service.PrivacyService;

@Component
public class UserErasureRequestedListener {

    private static final Logger log = LoggerFactory.getLogger(UserErasureRequestedListener.class);

    private final PrivacyService privacyService;

    public UserErasureRequestedListener(PrivacyService privacyService) {
        this.privacyService = privacyService;
    }

    /**
     * Caught, not rethrown: with no DLQ, a rejected message requeues and redelivers at once,
     * looping on the same failure and blocking every later erasure on this queue. Logging and
     * returning acks it and leaves the erasure request honestly PENDING, as the other services do.
     */
    @RabbitListener(queues = EventsConfig.ERASURE_REQUESTED_QUEUE)
    public void onUserErasureRequested(Events.UserErasureRequested event) {
        log.info("Erasing sharing data for user {}", event.userId());
        try {
            privacyService.eraseUserData(event.erasureRequestId(), event.userId());
        } catch (Exception e) {
            log.error("Failed to erase sharing data for user {} (erasureRequestId {}) — erasure request stays PENDING",
                    event.userId(), event.erasureRequestId(), e);
        }
    }
}
