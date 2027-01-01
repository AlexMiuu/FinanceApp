-- Percentage splits, partner income and settling up (docs/shared-design.md §3, §5, build steps 3-4).

-- Settling marks a set of agreed expenses as settled, with the amount that changed hands
-- outside the app (Argali never moves money).
CREATE TABLE settlements (
    id             uuid PRIMARY KEY,
    partnership_id uuid NOT NULL REFERENCES partnerships (id) ON DELETE CASCADE,
    from_user      uuid NOT NULL,           -- who paid the difference
    to_user        uuid NOT NULL,
    amount         bigint NOT NULL CHECK (amount >= 0),
    proposal_id    uuid NOT NULL REFERENCES proposals (id) ON DELETE CASCADE,
    settled_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_settlements_partnership ON settlements (partnership_id, settled_at DESC);

ALTER TABLE shared_expenses ADD COLUMN settlement_id uuid REFERENCES settlements (id) ON DELETE SET NULL;
-- The balance is a sum over exactly these rows; settling keeps the set small.
CREATE INDEX idx_shared_expenses_open ON shared_expenses (partnership_id)
    WHERE status = 'ACTIVE' AND settlement_id IS NULL;

-- One settle-up question open at a time per partnership.
CREATE UNIQUE INDEX uq_proposals_one_pending_settlement ON proposals (partnership_id)
    WHERE status = 'PENDING' AND kind = 'SETTLE';

-- Each member's normalised monthly income, from income.updated. Kept only while the person is in a
-- partnership (their partner may see it, D6) and deleted when it ends: nothing here for anyone else.
CREATE TABLE income_projection (
    user_id        uuid PRIMARY KEY,
    monthly_income bigint NOT NULL CHECK (monthly_income >= 0),
    updated_at     timestamptz NOT NULL
);
