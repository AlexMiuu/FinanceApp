package com.personalfinance.expense.events;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.Jackson2JavaTypeMapper;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.fasterxml.jackson.databind.ObjectMapper;

@Configuration
public class EventsConfig {

    public static final String EXCHANGE = "pf.events";
    public static final String USER_REGISTERED_QUEUE = "expense-service.user-registered";
    public static final String ERASURE_REQUESTED_QUEUE = "expense-service.user-erasure-requested";
    public static final String SHARED_EXPENSE_QUEUE = "expense-service.shared-expense-changed";
    public static final String PARTNERSHIP_ENDED_QUEUE = "expense-service.partnership-ended";

    @Bean
    TopicExchange eventsExchange() {
        return new TopicExchange(EXCHANGE, true, false);
    }

    @Bean
    Queue userRegisteredQueue() {
        return new Queue(USER_REGISTERED_QUEUE, true);
    }

    @Bean
    Binding userRegisteredBinding(Queue userRegisteredQueue, TopicExchange eventsExchange) {
        return BindingBuilder.bind(userRegisteredQueue).to(eventsExchange).with("user.registered");
    }

    @Bean
    Queue erasureRequestedQueue() {
        return new Queue(ERASURE_REQUESTED_QUEUE, true);
    }

    @Bean
    Binding erasureRequestedBinding(Queue erasureRequestedQueue, TopicExchange eventsExchange) {
        return BindingBuilder.bind(erasureRequestedQueue).to(eventsExchange).with("user.erasure.requested");
    }

    @Bean
    Queue sharedExpenseQueue() {
        return new Queue(SHARED_EXPENSE_QUEUE, true);
    }

    @Bean
    Binding sharedExpenseBinding(Queue sharedExpenseQueue, TopicExchange eventsExchange) {
        return BindingBuilder.bind(sharedExpenseQueue).to(eventsExchange).with("sharing.expense.changed");
    }

    @Bean
    Queue partnershipEndedQueue() {
        return new Queue(PARTNERSHIP_ENDED_QUEUE, true);
    }

    @Bean
    Binding partnershipEndedBinding(Queue partnershipEndedQueue, TopicExchange eventsExchange) {
        return BindingBuilder.bind(partnershipEndedQueue).to(eventsExchange).with("sharing.partnership.ended");
    }

    @Bean
    Jackson2JsonMessageConverter jsonMessageConverter(ObjectMapper objectMapper) {
        Jackson2JsonMessageConverter converter = new Jackson2JsonMessageConverter(objectMapper);
        // Deserialize into the @RabbitListener parameter type instead of the
        // publisher's __TypeId__ class (which lives in another service).
        converter.setTypePrecedence(Jackson2JavaTypeMapper.TypePrecedence.INFERRED);
        return converter;
    }

    @Bean
    RabbitTemplate rabbitTemplate(ConnectionFactory connectionFactory, Jackson2JsonMessageConverter converter) {
        RabbitTemplate template = new RabbitTemplate(connectionFactory);
        template.setMessageConverter(converter);
        return template;
    }
}
