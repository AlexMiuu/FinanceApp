package com.personalfinance.notification.service;

import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.personalfinance.notification.entity.NotificationEntity;
import com.personalfinance.notification.events.Events;
import com.personalfinance.notification.mapper.NotificationMapper;
import com.personalfinance.notification.repository.NotificationRepository;

/**
 * Notifications for sharing (docs/shared-design.md §6): invitations, proposals and the end of
 * a partnership. The notification is a nudge; the question itself lives in sharing-service's
 * inbox, so copy says what happened and leaves the answering to the app.
 *
 * When a partnership ends, everything shared is deleted (D5), so the notifications about it go
 * too, before the one that says it ended.
 */
@Service
public class SharingNotificationService {

    private static final String SOMEONE = "Your partner";

    private final NotificationRepository notifications;
    private final NotificationMapper mapper;
    private final SimpMessagingTemplate messaging;

    public SharingNotificationService(NotificationRepository notifications, NotificationMapper mapper,
            SimpMessagingTemplate messaging) {
        this.notifications = notifications;
        this.mapper = mapper;
        this.messaging = messaging;
    }

    @Transactional
    public void record(String routingKey, Events.SharingEvent event) {
        if (routingKey == null || event == null || event.recipients() == null) {
            return;
        }
        if ("sharing.partnership.ended".equals(routingKey) && event.partnershipId() != null) {
            notifications.deleteSharingNotificationsForPartnership(event.partnershipId().toString());
        }
        Map<String, Object> data = dataOf(event);
        for (UUID recipient : event.recipients()) {
            if (recipient == null) {
                continue;
            }
            Message message = messageFor(routingKey, event, recipient);
            if (message == null) {
                continue;
            }
            NotificationEntity saved = notifications.save(
                    new NotificationEntity(recipient, routingKey, message.title(), message.body(), data));
            messaging.convertAndSendToUser(recipient.toString(), "/queue/notifications", mapper.toDto(saved));
        }
    }

    record Message(String title, String body) {
    }

    /** Kept for callers that do not care who is reading; the settle-up copy then speaks generally. */
    static Message messageFor(String routingKey, Events.SharingEvent event) {
        return messageFor(routingKey, event, null);
    }

    static Message messageFor(String routingKey, Events.SharingEvent event, UUID reader) {
        String actor = nameOf(event.actorName());
        String what = expenseLine(event.amount(), event.note());
        String kind = event.kind() == null ? "" : event.kind();
        return switch (routingKey) {
            case "sharing.invitation.created" -> new Message("Sharing invite",
                    actor + " wants to share costs with you.");
            case "sharing.invitation.accepted" -> new Message("Invite accepted",
                    actor + " accepted. You now share costs.");
            case "sharing.invitation.declined" -> new Message("Invite declined",
                    actor + " declined your invite.");
            case "sharing.proposal.created" -> switch (kind) {
                case "DELETE_EXPENSE" -> new Message("Remove a shared expense",
                        actor + " wants to remove " + what + ".");
                case "CHANGE_SPLIT" -> new Message("New split proposed",
                        actor + " proposes a new split for " + what + ". " + yourPart(event.proposerShareBp(), "would be"));
                case "SETTLE" -> new Message("Settle up", actor + " wants to settle up. " + settleLine(event, reader));
                case "CREATE_GOAL" -> new Message("New shared goal", actor + " wants to save for " + quoted(event.note())
                        + " together, " + money(event.amount()) + ". Accept or decline it.");
                case "CLOSE_GOAL" -> new Message("Close a shared goal", actor + " wants to close " + quoted(event.note())
                        + ". The log stays.");
                default -> new Message("New shared expense", actor + " added " + what + ". "
                        + yourPart(event.proposerShareBp(), "is") + " Accept or decline it.");
            };
            case "sharing.proposal.accepted" -> switch (kind) {
                case "DELETE_EXPENSE" -> new Message("Removal accepted", actor + " agreed to remove " + what + ".");
                case "CHANGE_SPLIT" -> new Message("New split accepted", actor + " agreed to the new split for " + what + ".");
                case "SETTLE" -> new Message("Settled up", actor + " agreed. " + settleLine(event, reader));
                case "CREATE_GOAL" -> new Message("Shared goal agreed", actor + " agreed to save for "
                        + quoted(event.note()) + ".");
                case "CLOSE_GOAL" -> new Message("Shared goal closed", actor + " agreed to close " + quoted(event.note()) + ".");
                default -> new Message("Shared expense accepted", actor + " accepted " + what + ".");
            };
            case "sharing.proposal.declined" -> switch (kind) {
                case "DELETE_EXPENSE" -> new Message("Removal declined", actor + " wants to keep " + what + ".");
                case "CHANGE_SPLIT" -> new Message("New split declined", actor + " wants to keep the split for " + what + ".");
                case "SETTLE" -> new Message("Settle-up declined", actor + " did not settle up yet.");
                case "CREATE_GOAL" -> new Message("Shared goal declined", actor + " declined saving for "
                        + quoted(event.note()) + ".");
                case "CLOSE_GOAL" -> new Message("Goal stays open", actor + " wants to keep " + quoted(event.note()) + " open.");
                default -> new Message("Shared expense declined", actor + " declined " + what + ".");
            };
            case "sharing.proposal.withdrawn" -> new Message("Proposal withdrawn", switch (kind) {
                case "SETTLE" -> actor + " withdrew the settle-up.";
                case "CREATE_GOAL", "CLOSE_GOAL" -> actor + " withdrew the proposal about " + quoted(event.note()) + ".";
                default -> actor + " withdrew " + what + ".";
            });
            case "sharing.contribution.created" -> switch (kind) {
                case "DEPOSIT" -> new Message("Money in", actor + " put " + money(event.amount()) + " into "
                        + quoted(event.goalName()) + ".");
                case "WITHDRAWAL" -> new Message("Money out", actor + " took " + money(event.amount()) + " out of "
                        + quoted(event.goalName()) + ".");
                case "REVERSAL" -> new Message("Entry reversed", actor + " reversed "
                        + ("WITHDRAWAL".equals(event.reversedKind()) ? "taking out " : "putting in ")
                        + money(event.amount()) + " for " + quoted(event.goalName()) + ".");
                default -> null;
            };
            case "sharing.partnership.ended" -> "ERASED".equals(event.reason())
                    ? new Message("Sharing ended",
                            "Your partner deleted their data, so everything you shared is deleted too.")
                    : new Message("Sharing ended",
                            nameOf(event.endedByName()) + " stopped sharing. Everything you shared is deleted.");
            default -> null;
        };
    }

    /** "Your part is 40%." for the reader, who is the one not proposing. Two people. */
    static String yourPart(Integer proposerShareBp, String verb) {
        int proposer = proposerShareBp == null ? 50 : Math.round(proposerShareBp / 100f);
        return "Your part " + verb + " " + (100 - proposer) + "%.";
    }

    private static String money(Long amount) {
        return amount == null ? "an amount" : formatLei(amount) + " lei";
    }

    private static String quoted(String name) {
        return name == null || name.isBlank() ? "a shared goal" : name;
    }

    /** Who pays whom, said to the reader. */
    static String settleLine(Events.SharingEvent event, UUID reader) {
        long amount = event.amount() == null ? 0 : event.amount();
        if (amount == 0) {
            return "Nobody owes anything.";
        }
        String money = formatLei(amount) + " lei";
        if (reader != null && reader.equals(event.settleTo())) {
            return "You get " + money + ".";
        }
        if (reader != null && reader.equals(event.settleFrom())) {
            return "You pay " + money + ".";
        }
        return money + " changes hands.";
    }

    /** "45 lei", "45,50 lei · Groceries": whole lei, comma decimals only when there are some. */
    static String expenseLine(Long amount, String note) {
        String money = amount == null ? "a shared expense" : formatLei(amount) + " lei";
        return note == null || note.isBlank() ? money : money + " · " + note.trim();
    }

    static String formatLei(long bani) {
        long whole = Math.abs(bani) / 100;
        long fraction = Math.abs(bani) % 100;
        String grouped = String.format(Locale.ROOT, "%,d", whole).replace(',', ' ');
        return fraction == 0 ? grouped : grouped + "," + String.format(Locale.ROOT, "%02d", fraction);
    }

    private static String nameOf(String name) {
        return name == null || name.isBlank() ? SOMEONE : name;
    }

    private static Map<String, Object> dataOf(Events.SharingEvent event) {
        Map<String, Object> data = new LinkedHashMap<>();
        putIfPresent(data, "invitationId", event.invitationId());
        putIfPresent(data, "proposalId", event.proposalId());
        putIfPresent(data, "partnershipId", event.partnershipId());
        putIfPresent(data, "sharedExpenseId", event.sharedExpenseId());
        putIfPresent(data, "goalId", event.goalId());
        putIfPresent(data, "contributionId", event.contributionId());
        putIfPresent(data, "actorId", event.actorId() != null ? event.actorId() : event.endedBy());
        return data;
    }

    private static void putIfPresent(Map<String, Object> data, String key, UUID value) {
        if (value != null) {
            data.put(key, value.toString());
        }
    }
}
