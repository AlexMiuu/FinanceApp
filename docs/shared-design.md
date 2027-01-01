# Shared: two people, one plan

**Status:** built. Steps 1–6 (§11) are in place and verified end to end: `backend/sharing-service`, with
the expense-service, notification-service and user-service sides, and the Shared screen in
`frontend/src/features/shared` on the real API (an in-memory copy runs under `?demo`).
**Scope:** backend design for sharing costs and goals between two accounts, plus what it changes
in the frontend. "Shared" is the product word (handoff rule 4: never "Household"); the code uses
`sharing` and `partnership`.

## 1. Decisions already taken

| # | Decision | Consequence |
|---|---|---|
| D1 | The product owner's feature description wins over the UI handoff, which was written for its components. | Per-expense percentage splits and partner consent replace "split in half" and "undo, not confirm" for anything shared. `src/domain` (`ownShare`, `settlement`) and the Shared copy change with it. |
| D2 | Anything that affects both people needs the other person's consent. | A new shared expense, deleting one, changing its split, settling, creating or closing a shared goal are all **proposals** the partner accepts or declines. The proposer can withdraw while it is pending. |
| D3 | Two people now; groups later. | The schema is member-based (members, per-member shares, per-member responses), so groups need no table changes, only service rules. |
| D4 | While a shared expense waits for an answer, it counts in full against the payer. | The money has already left the payer's account. The split applies from acceptance. Refined while building: this holds when the payer proposed it. If the partner proposes an expense the payer made, it counts for nobody until the payer agrees, so nobody's day moves on something they have not confirmed. |
| D5 | When either person erases their data, everything shared is deleted. | Including the other person's view of it. See §8. |
| D6 | A partner sees the other's **income**, **shared expenses** and **shared goals**. Nothing else. | No personal expenses, no daily totals, no limits, no balances. Handoff OPEN-QUESTIONS #1 (daily totals) is answered **no**: the shared week view on Home goes. |
| D7 | The app suggests a fair split from the two incomes. | §5. A suggestion only; never applied without both agreeing. |

## 2. Where it lives

A new **`sharing-service`** (port 8086, `sharing_db`), behind the gateway at `/api/v1/sharing/**`.

Why not fold it into existing services:
- Every service today holds rows that belong to exactly one `user_id`, and its guards check exactly that.
  Sharing is the first feature where two people act on one record. Keeping the two-person authorisation in one
  service stops it leaking into `expense-service`'s invariants.
- Database-per-service (NFR-5) is the house rule.
- Invite codes, partnerships, shared expenses, proposals, settlements, shared goals and contributions are one
  cohesive domain with one state machine style.

It follows the existing patterns: Flyway migrations, RS256 JWT validation against user-service JWKS,
events on `pf.events` published after commit, a `PrivacyService` for export and erasure.

## 3. Data model (`sharing_db`)

Money is `bigint` bani. Shares are integer **basis points** (0–10 000), never floats.

```sql
-- One live code per account. Rotating replaces it; the old one stops working.
CREATE TABLE invite_codes (
    user_id    uuid PRIMARY KEY,
    code       text NOT NULL UNIQUE,          -- 10 chars, Crockford base32 (no I L O U)
    rotated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE partnerships (
    id         uuid PRIMARY KEY,
    status     text NOT NULL,                 -- ACTIVE | ENDED
    created_at timestamptz NOT NULL DEFAULT now(),
    ended_at   timestamptz
);

CREATE TABLE partnership_members (
    partnership_id uuid NOT NULL REFERENCES partnerships (id) ON DELETE CASCADE,
    user_id        uuid NOT NULL,
    display_name   text NOT NULL,             -- snapshot, refreshed from user events
    active         boolean NOT NULL DEFAULT true,
    joined_at      timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (partnership_id, user_id)
);
-- D3: one active partnership per person for now. Dropping this index is part of "groups".
CREATE UNIQUE INDEX uq_one_active_partnership ON partnership_members (user_id) WHERE active;

CREATE TABLE invitations (
    id           uuid PRIMARY KEY,
    from_user    uuid NOT NULL,
    to_user      uuid NOT NULL,               -- resolved from the code; the code itself is not stored here
    status       text NOT NULL,               -- PENDING | ACCEPTED | DECLINED | CANCELLED | EXPIRED
    created_at   timestamptz NOT NULL DEFAULT now(),
    expires_at   timestamptz NOT NULL,        -- 14 days
    responded_at timestamptz
);
CREATE UNIQUE INDEX uq_one_pending_invite ON invitations (from_user, to_user) WHERE status = 'PENDING';
CREATE INDEX idx_invitations_inbox ON invitations (to_user) WHERE status = 'PENDING';

CREATE TABLE shared_expenses (
    id             uuid PRIMARY KEY,
    partnership_id uuid NOT NULL REFERENCES partnerships (id) ON DELETE CASCADE,
    paid_by        uuid NOT NULL,
    amount         bigint NOT NULL CHECK (amount > 0),
    category_key   text NOT NULL,             -- food | transport | home | fun | health | other
    note           text,
    occurred_at    timestamptz NOT NULL,
    status         text NOT NULL,             -- PROPOSED | ACTIVE | DECLINED | DELETED
    settlement_id  uuid,                      -- set once settled
    created_by     uuid NOT NULL,
    created_at     timestamptz NOT NULL DEFAULT now(),
    version        integer NOT NULL DEFAULT 0 -- optimistic locking: two people act on one row
);
CREATE INDEX idx_shared_expenses_list ON shared_expenses (partnership_id, occurred_at DESC);
CREATE INDEX idx_shared_expenses_open ON shared_expenses (partnership_id)
    WHERE status = 'ACTIVE' AND settlement_id IS NULL;

-- The agreed split, one row per member. Written when a CREATE or SPLIT proposal is accepted,
-- never recomputed on read. Amounts sum to shared_expenses.amount; the payer takes odd bani.
CREATE TABLE expense_shares (
    shared_expense_id uuid NOT NULL REFERENCES shared_expenses (id) ON DELETE CASCADE,
    user_id           uuid NOT NULL,
    share_bp          integer NOT NULL CHECK (share_bp BETWEEN 0 AND 10000),
    amount            bigint NOT NULL CHECK (amount >= 0),
    PRIMARY KEY (shared_expense_id, user_id)
);

-- Every change that needs consent. Decided rows are never edited: this is also the audit trail.
CREATE TABLE proposals (
    id                uuid PRIMARY KEY,
    partnership_id    uuid NOT NULL REFERENCES partnerships (id) ON DELETE CASCADE,
    kind              text NOT NULL,          -- CREATE_EXPENSE | DELETE_EXPENSE | CHANGE_SPLIT
                                              -- | SETTLE | CREATE_GOAL | CLOSE_GOAL
    shared_expense_id uuid REFERENCES shared_expenses (id) ON DELETE CASCADE,
    shared_goal_id    uuid,
    payload           jsonb NOT NULL,         -- proposed shares in bp, settlement amount, goal fields
    proposed_by       uuid NOT NULL,
    status            text NOT NULL,          -- PENDING | ACCEPTED | DECLINED | WITHDRAWN | SUPERSEDED
    created_at        timestamptz NOT NULL DEFAULT now(),
    decided_at        timestamptz
);
-- One open question per expense at a time.
CREATE UNIQUE INDEX uq_one_pending_per_expense ON proposals (shared_expense_id)
    WHERE status = 'PENDING' AND shared_expense_id IS NOT NULL;
CREATE INDEX idx_proposals_pending ON proposals (partnership_id) WHERE status = 'PENDING';

-- Per-member answers. With two people there is one row per proposal; groups need all of them (D3).
CREATE TABLE proposal_responses (
    proposal_id  uuid NOT NULL REFERENCES proposals (id) ON DELETE CASCADE,
    user_id      uuid NOT NULL,
    decision     text NOT NULL,               -- ACCEPTED | DECLINED
    responded_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (proposal_id, user_id)
);

CREATE TABLE settlements (
    id             uuid PRIMARY KEY,
    partnership_id uuid NOT NULL REFERENCES partnerships (id) ON DELETE CASCADE,
    from_user      uuid NOT NULL,             -- who pays the difference
    to_user        uuid NOT NULL,
    amount         bigint NOT NULL CHECK (amount >= 0),
    proposal_id    uuid NOT NULL REFERENCES proposals (id),
    settled_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE shared_goals (
    id             uuid PRIMARY KEY,
    partnership_id uuid NOT NULL REFERENCES partnerships (id) ON DELETE CASCADE,
    name           text NOT NULL,
    target         bigint NOT NULL CHECK (target > 0),
    status         text NOT NULL,             -- PROPOSED | ACTIVE | CLOSED
    created_by     uuid NOT NULL,
    created_at     timestamptz NOT NULL DEFAULT now()
);

-- Append-only. A mistake is corrected with a reversing row, never an UPDATE or DELETE,
-- so every amount ever put in or taken out stays on the record.
CREATE TABLE goal_contributions (
    id          uuid PRIMARY KEY,
    goal_id     uuid NOT NULL REFERENCES shared_goals (id) ON DELETE CASCADE,
    user_id     uuid NOT NULL,
    amount      bigint NOT NULL CHECK (amount > 0),
    kind        text NOT NULL,                -- DEPOSIT | WITHDRAWAL | REVERSAL
    reverses_id uuid REFERENCES goal_contributions (id),
    note        text,
    created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_goal_contributions_goal ON goal_contributions (goal_id, created_at DESC);

-- Event-fed copy of each member's normalised monthly income (from income.updated, §6).
CREATE TABLE income_projection (
    user_id        uuid PRIMARY KEY,
    monthly_income bigint NOT NULL,
    updated_at     timestamptz NOT NULL
);
```

## 4. Flows

**Invite.** Every account has a code (generated on first request, rotatable). A enters B's code →
an invitation A→B, and B is notified. B accepts → a partnership with both as members; or declines.
A can cancel while it is pending; it expires after 14 days. Either person can already be in an
active partnership only if they leave it first (D3 index).
Codes are guessable in principle, so: 10 base32 characters (50 bits), redemption rate-limited per
account at the gateway (the token-bucket filters exist), and a code that gets three declines from
the same sender stops accepting invitations from them.

**Shared expense.** The payer (or either member, on the payer's behalf) proposes it with a split.
Until answered it is `PROPOSED` and counts in full against the payer (D4). Accepted →
`ACTIVE`, `expense_shares` written. Declined → `DECLINED`; it stays in the payer's own ledger as a
personal expense, since the money did leave their account (see open question Q2).
Deleting or changing the split of an active expense is another proposal on the same row; at most
one can be open at a time.

**Settle.** Either member proposes settling everything open: the amount is computed at proposal time
from `expense_shares` of active, unsettled expenses. Accepted → a `settlements` row, and those
expenses get `settlement_id`. A new shared expense created while a settlement is pending is not
part of it (the proposal payload lists the expense ids it covers).

**Shared goal.** Creating and closing a goal are proposals. Putting money in or taking it out is
your own money and is logged at once, without consent: both see every line with who, how much
and when. Corrections are reversal rows.

**Concurrency.** Both people can act on the same row at the same moment (one accepts while the
other withdraws). Every state change goes through `version` (optimistic locking); the loser gets
409 and the current state.

## 5. The fair split suggestion

Each person's share is in proportion to their monthly income:

```
share_bp(me) = round_to_500bp( 10000 × income(me) / (income(me) + income(partner)) )
```

- Rounded to steps of 5 % so it reads as a suggestion, not a calculation ("60 / 40", not "61.37 / 38.63").
- If either income is unknown or zero, suggest 50 / 50 and say why.
- Computed by `sharing-service` from `income_projection`, returned with the proposal form, never applied on its own.
- Amounts from percentages: every non-payer share is `floor(amount × bp / 10000)`; the payer takes the rest,
  which keeps the handoff's "payer takes the odd bani" rule and generalises to groups.

Caveat: `income_sources.amount` has no gross/net marker. The suggestion is only fair if both people enter
the same kind of figure; the income form should say "what arrives in your account" (net).

## 6. Events

Published by `sharing-service` (after commit, like every other service):

| Routing key | When | Consumers |
|---|---|---|
| `sharing.invitation.created` / `.accepted` / `.declined` | invite lifecycle | notification |
| `sharing.proposal.created` / `.accepted` / `.declined` / `.withdrawn` | any proposal | notification |
| `sharing.expense.changed` | an expense's status or shares change | expense, report, quest (so each person's day counts their share) |
| `sharing.partnership.ended` | leaving, or erasure of a member | expense, report, quest, notification |

Consumed: `income.updated` (→ `income_projection`) and `user.erasure.requested` (§8).
Display names come from the caller's access token (user-service puts the display name in the `name`
claim): the invite code keeps its owner's name, and each member's name is taken when they join. There is
no user directory to keep in step.

The notification is a convenience, not the source of truth: events are best-effort (no outbox), so
every pending invitation and proposal is also listed by `GET /api/v1/sharing/inbox`.

## 6a. API (as built)

All under `/api/v1/sharing`, behind the gateway, JWT required.

| Method and path | What it does |
|---|---|
| `GET /code`, `POST /code/rotate` | The caller's invite code (shown as `XXXXX-XXXXX`), made on first request |
| `GET /partnership`, `DELETE /partnership` | Status `NONE`, `INVITED` or `ACTIVE` with the partner; leaving deletes everything shared |
| `POST /invitations` `{code}` | Invite the code's owner. 10 tries per 10 minutes per account |
| `POST /invitations/{id}/accept` · `/decline` · `/cancel` | Answer (invitee) or take back (sender) |
| `GET /inbox` | Invitations and proposals waiting on the caller, and the caller's own waiting on the partner; `count` is the badge |
| `GET /expenses?from&to` | Shared expenses from the caller's side: `myCharge`, `shares`, `pendingProposal` |
| `POST /expenses` `{amount, category, note, occurredOn, paidBy: me\|partner, myShareBp?}` | Propose a new shared expense; no `myShareBp` means halves |
| `POST /expenses/{id}/deletion` | Propose removing an agreed expense |
| `POST /expenses/{id}/split` `{myShareBp}` | Propose a different split for an agreed, unsettled expense |
| `GET /incomes` | The caller's and the partner's monthly income totals (D6) |
| `GET /split-suggestion` | `{myShareBp, partnerShareBp, basis: INCOME\|EQUAL}` (D7); shown, never applied by itself |
| `GET /balance` | `owedToMe` (signed), open expenses, the pending settle-up |
| `POST /settlements` | Propose settling everything agreed and unsettled at today's balance |
| `GET /goals`, `POST /goals` `{name, target}` | Shared goals with each person's net part; propose one |
| `POST /goals/{id}/close` | Propose closing a goal; its log stays readable |
| `POST /goals/{id}/contributions` `{amount, kind: DEPOSIT\|WITHDRAWAL, note}` | The caller's own money in or out, logged at once; out is capped at what the caller put in |
| `POST /goals/{id}/contributions/{cid}/reverse` | Cancel one of the caller's own entries; the original stays, marked |
| `GET /contributions?from&to&goalId?` | The log for `[from, to)` in local dates (at most a year), newest first |
| `DELETE /expenses/{id}` | The payer drops a declined expense |
| `POST /proposals/{id}/accept` · `/decline` · `/withdraw` | Answer (partner) or withdraw (proposer) |
| `GET /export/me` | GDPR export |

expense-service adds `GET /api/v1/expenses/shared-charges?from&to`: what shared expenses count against
the caller's own day, next to their own expenses.

Rules settled while building steps 3–4:
- While a settle-up waits for an answer, nothing it could cover can be removed or re-split; a settled
  expense is final. New expenses can still be proposed (they are not part of it).
- Settling does not change what counted against each person's day; it only records that the money
  changed hands outside the app.
- Income reaches sharing-service only for people in a partnership: user-service re-announces both
  incomes when an invitation is accepted, and the copies are deleted when the partnership ends.
Rules settled while building steps 5–6:
- Starting and closing a goal need consent; money in and out does not (it is each person's own).
  Nothing moves while closing waits for an answer.
- The log never edits or deletes a line. A reversal points at the entry it cancels; each entry can be
  reversed once, only by its author, and not if that would leave them below zero in the goal.
- The Shared screen's chart leaves out reversed entries and their reversals (a correction is not money
  moving); the list below it shows them, marked.
- Leaving asks once before it deletes everything, in the same form as Profile's "Delete my data": it
  cannot be undone, so Undo is not possible (handoff rule 6's exception, extended).

- A leftover gap: `income.updated` fires when income is edited, not when a source's end date passes,
  so a lapsed source keeps counting until the next edit. Pre-existing in user-service; noted, not fixed.

## 7. What a partner can read (D6)

| Data | Partner sees |
|---|---|
| Income | The normalised monthly figure only (see Q1) |
| Shared expenses | All of them, with shares, status and history |
| Shared goals | Goals, every contribution and reversal |
| Everything else | Nothing: personal expenses, limits, daily totals, balances, categories |

Every endpoint resolves the caller's active partnership from the JWT subject and filters by it;
there is no endpoint that takes another user's id.

## 8. Erasure (D5)

On `user.erasure.requested` for a member:
1. Delete every partnership the user belongs to, with `ON DELETE CASCADE` taking members,
   shared expenses, shares, proposals, responses, settlements, goals and contributions with it.
2. Delete the user's invite code, invitations to and from them, and their income projection.
3. Publish `sharing.partnership.ended` so other services drop their copies for **both** people,
   and the remaining partner is notified that sharing ended (no figures in the notification).
4. Publish `user.erasure.completed` with `service=sharing`; add `sharing` to user-service's
   `expected-services` and a section to `docs/records-of-processing.md`.

This deliberately deletes the remaining partner's view too. Their own personal ledger is untouched;
shared expenses they paid for while `PROPOSED` or `DECLINED` were already in it (see Q2).

## 9. Reads and writes

Reads far outnumber writes (Home and Shared open many times a day; a couple adds tens of shared
expenses a month), but both are small. Plain Postgres with the indexes above is enough; no cache,
no separate read store. Because writes are rare, do the work at write time:
- Shares are written once, at acceptance, as amounts; reads never recompute percentages.
- The balance ("who owes whom") is a `SUM` over `idx_shared_expenses_open`. Settling keeps that set
  small, so the query stays bounded as history grows. A stored running total would save nothing and
  could drift.
- The inbox badge (pending proposals and invitations) is the most frequent read; it is a partial-index lookup.
- No synchronous calls between services on a read path; other services read event-fed copies.
- The real write-side risk is concurrency, not volume: optimistic locking on every shared row.

## 10. What changes elsewhere

- **user-service**: `expected-services` gains `sharing`; optionally a profile-updated event for names.
- **expense-service / report-service / quest-service**: consume `sharing.expense.changed` and
  `sharing.partnership.ended` into a per-user share projection, so "spent today" counts my share of
  active shared expenses and the full amount of my pending ones (D4).
- **notification-service**: bind `sharing.*`, with notification types and copy for each.
- **gateway**: route `/api/v1/sharing/**`.
- **frontend**: `ownShare` and `settlement` in `src/domain` generalise from halves to shares; the Shared
  screen gains the inbox, proposals with accept/decline, the split control with the suggestion, partner
  income, shared goals with their contribution log; the shared week view on Home goes (D6). Copy for all of
  it needs writing (no machine translation).

## 11. Build order

1. `sharing-service` skeleton, gateway route, invite codes, invitations, partnerships, erasure handler,
   notifications for invitations. Check: two accounts link and unlink end to end; erasure clears everything.
2. Shared expenses with CREATE / DELETE proposals at 50/50, the inbox, expense-service projection (D4).
3. Percentage splits: CHANGE_SPLIT, `expense_shares`, the income projection and the suggestion.
4. Settlement proposals and the balance.
5. Shared goals and the contribution log.
6. Frontend, against the real API, replacing the mock store's sharing parts.

## 12. Open questions

| # | Question | Default if not answered |
|---|---|---|
| Q1 | Does the partner see the monthly income **total**, or each income source (name, amount, recurrence)? | The total only. |
| Q2 | A declined shared expense: stays in the payer's ledger as personal, or disappears? | Stays as personal; the payer can delete it. |
| Q3 | Leaving a partnership (not erasure) with money still owed: allowed, blocked until settled, or settled automatically? And is the history kept read-only or deleted? | Allowed; the open balance is shown one last time; history is deleted, as with erasure. |
| Q4 | Can either member propose an expense the **other** paid? | Yes; it needs the payer's consent like any other. |
