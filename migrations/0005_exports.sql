-- PDF/video add-on: whether an invitation has paid for it, and whether an order includes it
ALTER TABLE invites ADD COLUMN exports_paid INTEGER NOT NULL DEFAULT 0;
ALTER TABLE payments ADD COLUMN exports INTEGER NOT NULL DEFAULT 0;
