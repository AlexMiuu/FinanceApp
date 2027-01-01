package com.personalfinance.expense.events;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import com.personalfinance.expense.service.SharedChargeService;

import lombok.RequiredArgsConstructor;

/** Keeps each person's share of shared expenses in step with sharing-service. */
@Component
@RequiredArgsConstructor
public class SharingEventsListener {

    private static final Logger log = LoggerFactory.getLogger(SharingEventsListener.class);

    private final SharedChargeService sharedCharges;

    /** Caught, not rethrown: with no DLQ a failure would redeliver forever and block the queue. */
    @RabbitListener(queues = EventsConfig.SHARED_EXPENSE_QUEUE)
    public void onSharedExpenseChanged(Events.SharedExpenseChanged event) {
        try {
            sharedCharges.apply(event);
        } catch (Exception e) {
            log.error("Failed to apply sharing.expense.changed for {}", event == null ? null : event.sharedExpenseId(), e);
        }
    }

    @RabbitListener(queues = EventsConfig.PARTNERSHIP_ENDED_QUEUE)
    public void onPartnershipEnded(Events.PartnershipEnded event) {
        try {
            sharedCharges.endPartnership(event == null ? null : event.partnershipId());
        } catch (Exception e) {
            log.error("Failed to apply sharing.partnership.ended for {}", event == null ? null : event.partnershipId(), e);
        }
    }
}
