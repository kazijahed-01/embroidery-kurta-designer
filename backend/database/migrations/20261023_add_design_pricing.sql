-- ============================================================
-- Thread & Bloom
-- Design Studio Pricing
--
-- Forward-only migration.
-- This migration does NOT modify existing products, designs,
-- orders, or order item price snapshots.
-- ============================================================


-- ============================================================
-- 1. KURTA STYLE PRICES
-- ============================================================

CREATE TABLE IF NOT EXISTS kurta_style_prices (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  price DECIMAL(10,2) NOT NULL CHECK (price >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- Seed the existing Design Studio styles.
-- ON CONFLICT DO NOTHING protects existing administrator prices
-- if this migration is accidentally executed more than once.

INSERT INTO kurta_style_prices (id, name, price)
VALUES
  ('straight', 'Straight Kurta', 799.00),
  ('anarkali', 'Anarkali', 999.00),
  ('a-line', 'A-Line', 899.00),
  ('short', 'Short Kurti', 699.00),
  ('long', 'Long Kurta', 899.00),
  ('western', 'Western Kurti', 799.00)
ON CONFLICT (id) DO NOTHING;


-- ============================================================
-- 2. FABRIC PRICES
-- ============================================================

CREATE TABLE IF NOT EXISTS fabric_prices (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  price DECIMAL(10,2) NOT NULL CHECK (price >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- Seed the existing Design Studio fabrics.

INSERT INTO fabric_prices (id, name, price)
VALUES
  ('cotton', 'Cotton', 0.00),
  ('linen', 'Linen', 200.00),
  ('silk', 'Silk', 500.00),
  ('rayon', 'Rayon', 150.00),
  ('chanderi', 'Chanderi', 400.00)
ON CONFLICT (id) DO NOTHING;


-- ============================================================
-- 3. UPDATED_AT TRIGGER FUNCTION
-- ============================================================

-- Use a pricing-specific function so this migration does not
-- depend on or replace any existing trigger function.

CREATE OR REPLACE FUNCTION update_design_pricing_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;


DROP TRIGGER IF EXISTS
  update_kurta_style_prices_updated_at
ON kurta_style_prices;

CREATE TRIGGER update_kurta_style_prices_updated_at
BEFORE UPDATE ON kurta_style_prices
FOR EACH ROW
EXECUTE FUNCTION update_design_pricing_updated_at();


DROP TRIGGER IF EXISTS
  update_fabric_prices_updated_at
ON fabric_prices;

CREATE TRIGGER update_fabric_prices_updated_at
BEFORE UPDATE ON fabric_prices
FOR EACH ROW
EXECUTE FUNCTION update_design_pricing_updated_at();


-- ============================================================
-- 4. ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE kurta_style_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE fabric_prices ENABLE ROW LEVEL SECURITY;


-- Everyone may read Design Studio pricing.
-- Administrative writes will be performed through the backend
-- after authMiddleware + adminMiddleware authorization.

DROP POLICY IF EXISTS
  "Kurta style prices are publicly readable"
ON kurta_style_prices;

CREATE POLICY
  "Kurta style prices are publicly readable"
ON kurta_style_prices
FOR SELECT
USING (true);


DROP POLICY IF EXISTS
  "Fabric prices are publicly readable"
ON fabric_prices;

CREATE POLICY
  "Fabric prices are publicly readable"
ON fabric_prices
FOR SELECT
USING (true);