-- Managed personalisation requests. Additive only: no existing table is changed.
CREATE TABLE custom_requests (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,            -- customer-facing id, e.g. EI-9F3A2C41
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  idempotency_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'received',
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  event_type TEXT NOT NULL,
  template TEXT NOT NULL DEFAULT '',    -- empty: designed from scratch
  details TEXT NOT NULL,                -- JSON: the validated form
  assignee TEXT NOT NULL DEFAULT '',
  invite_url TEXT NOT NULL DEFAULT '',  -- the finished invitation
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  due_at INTEGER NOT NULL,              -- set by the server: created_at + 7 days
  delivered_at INTEGER,
  UNIQUE (user_id, idempotency_key)
);
CREATE INDEX custom_requests_user ON custom_requests(user_id, created_at);
CREATE INDEX custom_requests_status ON custom_requests(status, due_at);

-- Private files (customer references and designer previews). Served only through authorised routes.
CREATE TABLE custom_files (
  id TEXT PRIMARY KEY,
  request_id TEXT REFERENCES custom_requests(id) ON DELETE CASCADE, -- NULL until submitted
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,     -- who uploaded it
  kind TEXT NOT NULL,                   -- reference | preview
  name TEXT NOT NULL,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX custom_files_request ON custom_files(request_id);

-- D1 rows are limited in size, so file bytes are stored in chunks.
CREATE TABLE custom_file_chunks (
  file_id TEXT NOT NULL REFERENCES custom_files(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL,
  data BLOB NOT NULL,
  PRIMARY KEY (file_id, seq)
);

CREATE TABLE custom_events (
  id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL REFERENCES custom_requests(id) ON DELETE CASCADE,
  actor TEXT NOT NULL,                  -- customer | team | system
  kind TEXT NOT NULL,                   -- status | message | note (notes are team-only)
  body TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE INDEX custom_events_request ON custom_events(request_id, created_at);

CREATE TABLE email_outbox (
  id TEXT PRIMARY KEY,
  to_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- pending | sent | failed
  attempts INTEGER NOT NULL DEFAULT 0,
  error TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE INDEX email_outbox_status ON email_outbox(status, created_at);
