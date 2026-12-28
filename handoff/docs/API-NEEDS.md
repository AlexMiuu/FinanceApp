# What the screens need from the backend

The backend is Java 21 / Spring Boot 3 microservices (RabbitMQ, PostgreSQL). **Read its OpenAPI spec or controllers first.** This page lists needs, not endpoints: map each to what exists, and where something is missing, tell the owner instead of inventing a contract. Until an endpoint exists, put the data behind a client interface (`ExpensesApi`, …) with an in-memory/MSW implementation seeded from `src/domain/fixtures/november.ts`, so the screens can be built and tested.

Money crosses the wire as integer bani (or as a decimal string convertible without loss), never as a float.

## Resources

| Resource | Fields the UI uses | Notes |
| --- | --- | --- |
| Expense | `id`, `occurredAt` (ISO date-time with offset), `name`, `category` (food, transport, home, fun, health, other), `amount` (bani, full amount), `shared`, `paidBy` (me / partner), `settled`, `source` (typed / statement) | `occurredAt`: Activity rows show the time. Category stored as the key; labels are UI copy. |
| Income | `id`, `occurredAt`, `name`, `amount` | Salary etc. Shown as a line in Activity and moves the account. |
| Account | `anchorAmount` (bani), `anchoredAt` | The balance the user typed once ("what your bank shows today"). The client (or a read model) derives the current balance with `accountBalance`: anchor − expenses paid + income since the anchor. |
| Limit history | list of `{ from, perDay }` and `pending: { perDay, from } | null` | `from` is a date. Applying a pending change on Monday is a server job (`applyPending`); past days keep their limit. |
| Category limits | `{ category: monthlyLimit }` | Edited in Insights. 0 = none. |
| Goals (targets) | `id`, `name`, `target`, `saved` | `saved` grows when money is put aside. |
| Put-aside total | derived | Sum of money put aside, used with `ghost().kept` for what is available. |
| Partner link | `status` (none, invited, joined), `partnerName`, invite link | Invite carries no spending data. |
| Partner daily totals | `[{ date, total }]` for the current week | Only if OPEN-QUESTIONS #1 is approved. |
| Preferences | theme, textSize (1, 1.15, 1.3), reduceMotion, eveningReminder, language | Mirror to `localStorage` so the first paint is right. |
| History | monthly totals; weekly under-limit counts | OPEN-QUESTIONS #9. |

## Operations

- List expenses and income for a month; list for a date range (week view, Activity filters can be client-side for one month).
- Create, update, delete an expense or income. **Delete must be reversible for 8 seconds**: either a soft delete with restore, or the client re-creates the record with the same id on Undo. Pick the approach with the backend owner; the UI needs `undo` to restore the exact previous state (id, time, source).
- Bulk create from an import (one call, returns the new ids so the import can be undone as a group).
- Parse a statement: upload CSV or PDF, return `StatementRow[]` (date, raw text, merchant name, suggested category, amount, credit flag). Duplicate flagging can run client-side with `flagRows` against the month's typed expenses.
- Settle: mark all open shared expenses settled; undo reverses it.
- Schedule or cancel the pending limit change; the server rejects a change if one was already applied this week and values outside 50 to 2 000 lei.
- Put money aside for a target; add, remove target.
- Set the account anchor.
- Invite a partner, resend, cancel; accept (on the partner's side).
- Export my data (CSV); delete my data.

## Rules the server must agree with the client on

These are implemented and tested in `src/domain`. If the server computes any of them (reports, notifications, history), use the same definitions: a shared expense counts half toward each person (payer takes the odd bani); the limit applies per day with history; a day is "over" when spent > limit; a good week is 5 or more of 7 days not over; the ghost is the sum of the amounts above the limit on over days this month; weeks run Monday to Sunday in the user's time zone.

## Security notes for the frontend

- Statements contain bank text and merchant names: render as text, never as HTML.
- Do not log amounts, names or statement contents to analytics or the console.
- Do not put tokens in `localStorage`; follow the repo's existing auth approach.
- Respect the repo's RBAC conventions; the user only ever sees their own data plus the partner's shared totals.
