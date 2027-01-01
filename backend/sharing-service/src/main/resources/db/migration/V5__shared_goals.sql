-- Shared goals and the contribution log (docs/shared-design.md §3, §4, build step 5).

CREATE TABLE shared_goals (
    id             uuid PRIMARY KEY,
    partnership_id uuid NOT NULL REFERENCES partnerships (id) ON DELETE CASCADE,
    name           text NOT NULL,
    target         bigint NOT NULL CHECK (target > 0),
    status         text NOT NULL,           -- PROPOSED | ACTIVE | DECLINED | WITHDRAWN | CLOSED
    created_by     uuid NOT NULL,
    created_at     timestamptz NOT NULL DEFAULT now(),
    closed_at      timestamptz,
    version        integer NOT NULL DEFAULT 0
);
CREATE INDEX idx_shared_goals_partnership ON shared_goals (partnership_id, created_at);

-- Append-only: a mistake is corrected with a REVERSAL row pointing at it, never an UPDATE or a
-- DELETE, so every amount anyone put in or took out stays on the record.
CREATE TABLE goal_contributions (
    id             uuid PRIMARY KEY,
    goal_id        uuid NOT NULL REFERENCES shared_goals (id) ON DELETE CASCADE,
    partnership_id uuid NOT NULL REFERENCES partnerships (id) ON DELETE CASCADE,
    user_id        uuid NOT NULL,
    kind           text NOT NULL,           -- DEPOSIT | WITHDRAWAL | REVERSAL
    amount         bigint NOT NULL CHECK (amount > 0),
    reverses_id    uuid REFERENCES goal_contributions (id),
    note           text,
    created_at     timestamptz NOT NULL DEFAULT now()
);
-- The log is read by period across all goals, or for one goal.
CREATE INDEX idx_goal_contributions_log ON goal_contributions (partnership_id, created_at DESC);
CREATE INDEX idx_goal_contributions_goal ON goal_contributions (goal_id, created_at DESC);
-- An entry can be reversed once.
CREATE UNIQUE INDEX uq_goal_contributions_reversed_once ON goal_contributions (reverses_id) WHERE reverses_id IS NOT NULL;

ALTER TABLE proposals ADD COLUMN shared_goal_id uuid REFERENCES shared_goals (id) ON DELETE CASCADE;
-- One open question per goal at a time, as for expenses.
CREATE UNIQUE INDEX uq_proposals_one_pending_per_goal ON proposals (shared_goal_id)
    WHERE status = 'PENDING' AND shared_goal_id IS NOT NULL;
