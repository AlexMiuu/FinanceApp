package com.personalfinance.sharing.events;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import com.personalfinance.sharing.service.IncomeService;

@Component
public class IncomeUpdatedListener {

    private static final Logger log = LoggerFactory.getLogger(IncomeUpdatedListener.class);

    private final IncomeService incomeService;

    public IncomeUpdatedListener(IncomeService incomeService) {
        this.incomeService = incomeService;
    }

    /** Caught, not rethrown: with no DLQ a failure would redeliver forever and block the queue. */
    @RabbitListener(queues = EventsConfig.INCOME_QUEUE)
    public void onIncomeUpdated(Events.IncomeUpdated event) {
        try {
            incomeService.apply(event);
        } catch (Exception e) {
            log.error("Failed to apply income.updated for {}", event == null ? null : event.userId(), e);
        }
    }
}
