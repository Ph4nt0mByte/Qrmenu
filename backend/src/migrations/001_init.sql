-- Multi-Tenant Restaurant QR Menu & Delivery Bridge
-- Initial schema (all tables prefixed with qr_)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Automatically maintain updated_at columns
CREATE OR REPLACE FUNCTION qr_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------------------------------------
-- Restaurants
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS qr_restaurants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  delivery_platform_id TEXT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  tagline TEXT,
  phone TEXT,
  address TEXT,
  latitude DECIMAL(10, 8) NULL,
  longitude DECIMAL(11, 8) NULL,
  wifi_name TEXT,
  wifi_password TEXT,
  logo_url TEXT,
  cover_url TEXT,
  theme_id TEXT NOT NULL DEFAULT 'midnight-dark',
  accent_color TEXT NOT NULL DEFAULT '#F59E0B',
  default_lang TEXT NOT NULL DEFAULT 'en',
  delivery_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- Users (SUPER_ADMIN or MERCHANT)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS qr_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NULL REFERENCES qr_restaurants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('SUPER_ADMIN', 'MERCHANT')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- Categories
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS qr_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES qr_restaurants(id) ON DELETE CASCADE,
  delivery_platform_id TEXT NULL,
  name_en TEXT NOT NULL,
  name_am TEXT,
  name_om TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- Items / dishes
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS qr_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES qr_categories(id) ON DELETE CASCADE,
  restaurant_id UUID NOT NULL REFERENCES qr_restaurants(id) ON DELETE CASCADE,
  delivery_platform_id TEXT NULL,
  name_en TEXT NOT NULL,
  name_am TEXT,
  name_om TEXT,
  description_en TEXT,
  description_am TEXT,
  description_om TEXT,
  price DECIMAL(10,2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'ETB',
  image_url TEXT,
  is_fasting BOOLEAN NOT NULL DEFAULT FALSE,
  is_spicy BOOLEAN NOT NULL DEFAULT FALSE,
  is_popular BOOLEAN NOT NULL DEFAULT FALSE,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_qr_restaurants_slug ON qr_restaurants (slug);
CREATE INDEX IF NOT EXISTS idx_qr_categories_restaurant ON qr_categories (restaurant_id);
CREATE INDEX IF NOT EXISTS idx_qr_items_category ON qr_items (category_id);
CREATE INDEX IF NOT EXISTS idx_qr_items_restaurant ON qr_items (restaurant_id);
CREATE INDEX IF NOT EXISTS idx_qr_users_restaurant ON qr_users (restaurant_id);

-- Sync lookup indexes (by delivery platform id)
CREATE UNIQUE INDEX IF NOT EXISTS uq_qr_restaurants_delivery
  ON qr_restaurants (delivery_platform_id)
  WHERE delivery_platform_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_qr_categories_delivery
  ON qr_categories (restaurant_id, delivery_platform_id)
  WHERE delivery_platform_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_qr_items_delivery
  ON qr_items (restaurant_id, delivery_platform_id)
  WHERE delivery_platform_id IS NOT NULL;

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_qr_restaurants_updated ON qr_restaurants;
CREATE TRIGGER trg_qr_restaurants_updated
  BEFORE UPDATE ON qr_restaurants
  FOR EACH ROW EXECUTE FUNCTION qr_set_updated_at();

DROP TRIGGER IF EXISTS trg_qr_items_updated ON qr_items;
CREATE TRIGGER trg_qr_items_updated
  BEFORE UPDATE ON qr_items
  FOR EACH ROW EXECUTE FUNCTION qr_set_updated_at();
