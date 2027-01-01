package com.personalfinance.sharing.events;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.converter.Jackson2JavaTypeMapper;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.fasterxml.jackson.databind.ObjectMapper;

@Configuration
public class EventsConfig {

    public static final String EXCHANGE = "pf.events";
    public static final String ERASURE_REQUESTED_QUEUE = "sharing-service.user-erasure-requested";
    public static final String INCOME_QUEUE = "sharing-service.income-updated";

    @Bean
    TopicExchange eventsExchange() {
        return new TopicExchange(EXCHANGE, true, false);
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
    Queue incomeQueue() {
        return new Queue(INCOME_QUEUE, true);
    }

    @Bean
    Binding incomeBinding(Queue incomeQueue, TopicExchange eventsExchange) {
        return BindingBuilder.bind(incomeQueue).to(eventsExchange).with("income.updated");
    }

    @Bean
    Jackson2JsonMessageConverter jsonMessageConverter(ObjectMapper objectMapper) {
        Jackson2JsonMessageConverter converter = new Jackson2JsonMessageConverter(objectMapper);
        converter.setTypePrecedence(Jackson2JavaTypeMapper.TypePrecedence.INFERRED);
        return converter;
    }

    /** Declared so outbound events are JSON; Boot's default template would Java-serialize them. */
    @Bean
    RabbitTemplate rabbitTemplate(ConnectionFactory connectionFactory, Jackson2JsonMessageConverter converter) {
        RabbitTemplate template = new RabbitTemplate(connectionFactory);
        template.setMessageConverter(converter);
        return template;
    }
}
