-- Snapshot of what a pending delivery sync changes (before/after values).
ALTER TABLE qr_delivery_sync_queue
  ADD COLUMN IF NOT EXISTS changes JSONB;
