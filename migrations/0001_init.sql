CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT,
  image TEXT,
  drive_refresh_enc TEXT,          -- AES-GCM encrypted Google refresh token (drive.file scope)
  drive_connected_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE TABLE invites (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  occasion TEXT NOT NULL,
  template TEXT NOT NULL,
  data TEXT NOT NULL,
  paid INTEGER NOT NULL DEFAULT 0,
  paid_at INTEGER,
  views INTEGER NOT NULL DEFAULT 0,
  drive_folders TEXT,              -- JSON: { root, photos, album, music, preview }
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX invites_user ON invites(user_id);

CREATE TABLE payments (
  id TEXT PRIMARY KEY,
  invite_id TEXT NOT NULL REFERENCES invites(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  order_id TEXT NOT NULL UNIQUE,
  payment_id TEXT,
  amount INTEGER NOT NULL,
  currency TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'created',
  created_at INTEGER NOT NULL
);

CREATE TABLE wishes (
  id TEXT PRIMARY KEY,
  invite_id TEXT NOT NULL REFERENCES invites(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  message TEXT NOT NULL,
  hidden INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX wishes_invite ON wishes(invite_id);

CREATE TABLE rsvps (
  id TEXT PRIMARY KEY,
  invite_id TEXT NOT NULL REFERENCES invites(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  contact TEXT,
  attending INTEGER NOT NULL,
  guests INTEGER NOT NULL DEFAULT 1,
  events TEXT NOT NULL DEFAULT '[]',
  dietary TEXT,
  answer TEXT,
  note TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX rsvps_invite ON rsvps(invite_id);

-- Files live in the owner's Google Drive; we only keep the pointer.
CREATE TABLE media (
  id TEXT PRIMARY KEY,
  invite_id TEXT NOT NULL REFERENCES invites(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,              -- gallery | album | music | preview
  drive_file_id TEXT NOT NULL,
  mime TEXT NOT NULL,
  name TEXT,
  uploader_name TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX media_invite ON media(invite_id, kind);
