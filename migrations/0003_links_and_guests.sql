-- Universal links, safe link changes and group links. Additive only: no existing row is changed.

-- Every address an invitation has been published at. Kept after a rename or deletion so it is never
-- handed to a different invitation.
CREATE TABLE invite_aliases (
  slug TEXT PRIMARY KEY,
  invite_id TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

-- Links that show a guest only some of the functions.
CREATE TABLE invite_groups (
  token TEXT PRIMARY KEY,
  invite_id TEXT NOT NULL REFERENCES invites(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  events TEXT NOT NULL,            -- JSON: event ids
  created_at INTEGER NOT NULL
);
CREATE INDEX invite_groups_invite ON invite_groups(invite_id);

-- A random id kept in the guest's browser, so sending a reply again corrects it instead of adding another.
ALTER TABLE rsvps ADD COLUMN guest_key TEXT;
CREATE INDEX rsvps_guest ON rsvps(invite_id, guest_key);
