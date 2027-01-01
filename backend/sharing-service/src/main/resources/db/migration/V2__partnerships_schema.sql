-- Invite codes, invitations and partnerships (docs/shared-design.md §3, build step 1).
-- user ids come from user-service; there are no cross-database foreign keys.

-- One live code per account. Rotating replaces it, and the old one stops working.
CREATE TABLE invite_codes (
    user_id    uuid PRIMARY KEY,
    code       text NOT NULL UNIQUE,
    owner_name text NOT NULL,                -- from the token, so an invitation can say who it is for
    rotated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE partnerships (
    id         uuid PRIMARY KEY,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE partnership_members (
    id             uuid PRIMARY KEY,
    partnership_id uuid NOT NULL REFERENCES partnerships (id) ON DELETE CASCADE,
    user_id        uuid NOT NULL,
    display_name   text NOT NULL,
    joined_at      timestamptz NOT NULL DEFAULT now()
);
-- Two people, one partnership each (D3). Groups are the day this index is relaxed.
CREATE UNIQUE INDEX uq_partnership_members_user ON partnership_members (user_id);
CREATE INDEX idx_partnership_members_partnership ON partnership_members (partnership_id);

CREATE TABLE invitations (
    id           uuid PRIMARY KEY,
    from_user    uuid NOT NULL,
    from_name    text NOT NULL,
    to_user      uuid NOT NULL,
    to_name      text NOT NULL,
    status       text NOT NULL,             -- PENDING | ACCEPTED | DECLINED | CANCELLED | EXPIRED
    created_at   timestamptz NOT NULL DEFAULT now(),
    expires_at   timestamptz NOT NULL,      -- past it, a PENDING invitation reads as expired
    responded_at timestamptz,
    CHECK (from_user <> to_user)
);
CREATE UNIQUE INDEX uq_invitations_one_pending ON invitations (from_user, to_user) WHERE status = 'PENDING';
CREATE INDEX idx_invitations_to_pending ON invitations (to_user) WHERE status = 'PENDING';
CREATE INDEX idx_invitations_from_pending ON invitations (from_user) WHERE status = 'PENDING';
