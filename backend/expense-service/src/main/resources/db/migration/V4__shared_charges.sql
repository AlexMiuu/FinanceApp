-- Shared expenses, as they count against each person's own day (docs/shared-design.md D4).
-- An event-fed copy of sharing-service's picture: sharing.expense.changed replaces the rows for
-- one expense, sharing.partnership.ended deletes a partnership's rows. Not a source of truth.

CREATE TABLE shared_charges (
    id                uuid PRIMARY KEY,
    shared_expense_id uuid NOT NULL,
    partnership_id    uuid NOT NULL,
    user_id           uuid NOT NULL,
    amount            bigint NOT NULL CHECK (amount >= 0),   -- bani: this person's part of it
    category_key      text NOT NULL,
    note              text,
    occurred_on       date NOT NULL,
    status            text NOT NULL,                          -- PROPOSED | ACTIVE | DECLINED
    UNIQUE (shared_expense_id, user_id)
);
CREATE INDEX idx_shared_charges_user_date ON shared_charges (user_id, occurred_on);
CREATE INDEX idx_shared_charges_partnership ON shared_charges (partnership_id);

-- The newest version seen per shared expense, kept even when it has no charges (deleted), so
-- an older event that arrives late cannot bring its rows back.
CREATE TABLE shared_expense_versions (
    shared_expense_id uuid PRIMARY KEY,
    partnership_id    uuid NOT NULL,
    version           integer NOT NULL
);
CREATE INDEX idx_shared_expense_versions_partnership ON shared_expense_versions (partnership_id);
