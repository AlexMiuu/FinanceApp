-- Shared expenses and the proposals that change them (docs/shared-design.md §3, build step 2).
-- Money is bigint bani; shares are integer basis points (0-10 000), never floats.

CREATE TABLE shared_expenses (
    id             uuid PRIMARY KEY,
    partnership_id uuid NOT NULL REFERENCES partnerships (id) ON DELETE CASCADE,
    paid_by        uuid NOT NULL,
    amount         bigint NOT NULL CHECK (amount > 0),
    category_key   text NOT NULL,           -- food | transport | home | fun | health | other
    note           text,
    occurred_on    date NOT NULL,
    status         text NOT NULL,           -- PROPOSED | ACTIVE | DECLINED | DELETED
    created_by     uuid NOT NULL,
    created_at     timestamptz NOT NULL DEFAULT now(),
    updated_at     timestamptz NOT NULL DEFAULT now(),
    version        integer NOT NULL DEFAULT 0   -- optimistic locking: two people act on one row
);
CREATE INDEX idx_shared_expenses_list ON shared_expenses (partnership_id, occurred_on DESC);

-- The agreed split, one row per member, written when a proposal is accepted and never
-- recomputed on read. Amounts sum to the expense; the payer takes the odd bani.
CREATE TABLE expense_shares (
    id                uuid PRIMARY KEY,
    shared_expense_id uuid NOT NULL REFERENCES shared_expenses (id) ON DELETE CASCADE,
    user_id           uuid NOT NULL,
    share_bp          integer NOT NULL CHECK (share_bp BETWEEN 0 AND 10000),
    amount            bigint NOT NULL CHECK (amount >= 0),
    UNIQUE (shared_expense_id, user_id)
);

-- Every change that needs the partner's consent. Decided rows are never edited,
-- so this is also the audit trail.
CREATE TABLE proposals (
    id                uuid PRIMARY KEY,
    partnership_id    uuid NOT NULL REFERENCES partnerships (id) ON DELETE CASCADE,
    kind              text NOT NULL,        -- CREATE_EXPENSE | DELETE_EXPENSE (more kinds in later steps)
    shared_expense_id uuid REFERENCES shared_expenses (id) ON DELETE CASCADE,
    payload           jsonb NOT NULL DEFAULT '{}'::jsonb,
    proposed_by       uuid NOT NULL,
    proposer_name     text NOT NULL,
    status            text NOT NULL,        -- PENDING | ACCEPTED | DECLINED | WITHDRAWN
    created_at        timestamptz NOT NULL DEFAULT now(),
    decided_at        timestamptz,
    version           integer NOT NULL DEFAULT 0
);
-- One open question per expense at a time.
CREATE UNIQUE INDEX uq_proposals_one_pending_per_expense ON proposals (shared_expense_id)
    WHERE status = 'PENDING' AND shared_expense_id IS NOT NULL;
CREATE INDEX idx_proposals_pending ON proposals (partnership_id) WHERE status = 'PENDING';

-- One answer per member. With two people that is one row per proposal; groups need all of them.
CREATE TABLE proposal_responses (
    id           uuid PRIMARY KEY,
    proposal_id  uuid NOT NULL REFERENCES proposals (id) ON DELETE CASCADE,
    user_id      uuid NOT NULL,
    decision     text NOT NULL,             -- ACCEPTED | DECLINED
    responded_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (proposal_id, user_id)
);
