-- Guests who opened a shared invitation and told it their name. Additive only: no existing row is changed.
-- One row per guest session (one browser on one invitation), not per verified person: the same person on two
-- devices is two sessions, and two people with the same name are two sessions.
CREATE TABLE guests (
  id TEXT PRIMARY KEY,
  invite_id TEXT NOT NULL REFERENCES invites(id) ON DELETE CASCADE,
  session_hash TEXT NOT NULL,      -- SHA-256 of a random key kept only in the guest's browser
  name TEXT NOT NULL,
  group_token TEXT,                -- the group link the guest came through, if any
  first_opened_at INTEGER NOT NULL,
  last_opened_at INTEGER NOT NULL,
  open_count INTEGER NOT NULL DEFAULT 1, -- visits, at most one per half hour
  rsvp_id TEXT,                    -- the guest's own reply, once sent
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (invite_id, session_hash)
);
CREATE INDEX guests_invite_recent ON guests(invite_id, last_opened_at DESC);
