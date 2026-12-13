CREATE TABLE IF NOT EXISTS qr_delivery_sync_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES qr_restaurants(id) ON DELETE CASCADE,
  item_id UUID NULL,
  delivery_item_id TEXT NULL,
  action TEXT NOT NULL CHECK (action IN ('UPSERT', 'DELETE')),
  item_name TEXT NOT NULL,
  price DECIMAL(10, 2) NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ NULL
);

CREATE INDEX IF NOT EXISTS idx_qr_sync_queue_status ON qr_delivery_sync_queue (status, created_at DESC);
