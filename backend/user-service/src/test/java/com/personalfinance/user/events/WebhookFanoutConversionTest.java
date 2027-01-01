package com.personalfinance.user.events;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.nio.charset.StandardCharsets;

import org.junit.jupiter.api.Test;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.core.MessageProperties;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.amqp.support.converter.Jackson2JavaTypeMapper;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConversionException;
import org.springframework.amqp.support.converter.SimpleMessageConverter;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.personalfinance.user.config.WebhookEventsConfig;

/**
 * Regression: every event fanned out to webhooks was rejected before the fan-out ran, because the
 * service-wide JSON converter tried to load the publisher's class named in {@code __TypeId__}.
 */
class WebhookFanoutConversionTest {

    /** What expense-service actually publishes: JSON, typed with a class user-service does not have. */
    private static Message categoryChanged() {
        MessageProperties properties = new MessageProperties();
        properties.setContentType(MessageProperties.CONTENT_TYPE_JSON);
        properties.setHeader("__TypeId__", "com.personalfinance.expense.events.Events$CategoryChanged");
        return new Message("{\"categoryId\":\"c1\",\"name\":\"Food\"}".getBytes(StandardCharsets.UTF_8), properties);
    }

    @Test
    void theServiceWideJsonConverterCannotReadAnotherServicesEvent() {
        Jackson2JsonMessageConverter json = new Jackson2JsonMessageConverter(new ObjectMapper());
        json.setTypePrecedence(Jackson2JavaTypeMapper.TypePrecedence.INFERRED);

        assertThatThrownBy(() -> json.fromMessage(categoryChanged()))
                .isInstanceOf(MessageConversionException.class)
                .hasMessageContaining("CategoryChanged");
    }

    @Test
    void thePassThroughConverterKeepsTheOriginalBytes() {
        Message event = categoryChanged();

        Object body = new SimpleMessageConverter().fromMessage(event);

        assertThat(body).isEqualTo(event.getBody());
    }

    @Test
    void theFanOutListenerUsesThePassThroughFactory() throws NoSuchMethodException {
        RabbitListener listener = WebhookListeners.class
                .getMethod("onDomainEvent", Message.class, String.class)
                .getAnnotation(RabbitListener.class);

        assertThat(listener.containerFactory()).isEqualTo(WebhookEventsConfig.RAW_MESSAGE_LISTENER_FACTORY);
    }
}
