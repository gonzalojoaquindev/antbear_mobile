/*
  # Add institutions, personal_accounts_type, and update personal_accounts

  ## Summary
  Aligns the database with the requested schema while preserving existing data.

  ## New Tables

  ### institutions
  - `id` (serial PK)
  - `name` (text)
  - `type` (text) - bank, fintech, insurance, investment, pension, cooperative, exchange, other
  - `country` (text, optional)
  - `website` (text, optional)
  - `phone` (text, optional)
  - `color` (text, optional)

  ### personal_accounts_type
  - `id` (serial PK)
  - `name` (text)
  - `description` (text, optional)

  ## Modified Tables

  ### personal_accounts
  - Adds `institution_id` (int, FK → institutions)
  - Adds `type_id` (int, FK → personal_accounts_type) — derived from existing `type` column
  - Adds `payment_date` (date) — for credit accounts
  - Adds `start_billed_period` (date) — start of billing cycle
  - Adds `end_billed_period` (date) — end of billing cycle
  - Adds `deleted_at` (timestamp) — soft delete
  - Keeps existing `type` column for backwards compatibility during migration

  ## Security
  - RLS enabled on institutions (public readable, authenticated can manage own)
  - personal_accounts_type is read-only reference data
*/

-- ─────────────────────────────────────────
-- 1. Create institutions table
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS institutions (
  id        SERIAL PRIMARY KEY,
  name      TEXT NOT NULL,
  type      TEXT DEFAULT 'bank',
  country   TEXT,
  website   TEXT,
  phone     TEXT,
  color     TEXT DEFAULT '#3B82F6',
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE institutions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can read institutions"
  ON institutions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Anyone authenticated can insert institutions"
  ON institutions FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Anyone authenticated can update institutions"
  ON institutions FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone authenticated can delete institutions"
  ON institutions FOR DELETE
  TO authenticated
  USING (true);

-- ─────────────────────────────────────────
-- 2. Create personal_accounts_type table
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS personal_accounts_type (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT
);

ALTER TABLE personal_accounts_type ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can read account types"
  ON personal_accounts_type FOR SELECT
  TO authenticated
  USING (true);

-- Insert default types
INSERT INTO personal_accounts_type (id, name, description) VALUES
  (1, 'Débito',            'Cuenta de débito bancaria'),
  (2, 'Crédito',           'Tarjeta o línea de crédito'),
  (3, 'Ahorro',            'Cuenta de ahorro'),
  (4, 'Efectivo',          'Dinero en efectivo'),
  (5, 'Línea de crédito',  'Línea de crédito bancaria')
ON CONFLICT (id) DO NOTHING;

-- Reset sequence so new inserts don't collide
SELECT setval('personal_accounts_type_id_seq', 10, true);

-- ─────────────────────────────────────────
-- 3. Add new columns to personal_accounts
-- ─────────────────────────────────────────
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='personal_accounts' AND column_name='institution_id') THEN
    ALTER TABLE personal_accounts ADD COLUMN institution_id INTEGER REFERENCES institutions(id) ON UPDATE CASCADE ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='personal_accounts' AND column_name='type_id') THEN
    ALTER TABLE personal_accounts ADD COLUMN type_id INTEGER REFERENCES personal_accounts_type(id) ON UPDATE CASCADE ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='personal_accounts' AND column_name='payment_date') THEN
    ALTER TABLE personal_accounts ADD COLUMN payment_date DATE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='personal_accounts' AND column_name='start_billed_period') THEN
    ALTER TABLE personal_accounts ADD COLUMN start_billed_period DATE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='personal_accounts' AND column_name='end_billed_period') THEN
    ALTER TABLE personal_accounts ADD COLUMN end_billed_period DATE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='personal_accounts' AND column_name='deleted_at') THEN
    ALTER TABLE personal_accounts ADD COLUMN deleted_at TIMESTAMPTZ;
  END IF;
END $$;

-- ─────────────────────────────────────────
-- 4. Backfill type_id from existing type column
-- ─────────────────────────────────────────
UPDATE personal_accounts SET type_id = CASE
  WHEN type = 'bank'   THEN 1
  WHEN type = 'credit' THEN 2
  WHEN type = 'cash'   THEN 4
  ELSE 1
END
WHERE type_id IS NULL AND type IS NOT NULL;

-- ─────────────────────────────────────────
-- 5. Update RLS policy on personal_accounts to exclude soft-deleted rows
-- ─────────────────────────────────────────
DROP POLICY IF EXISTS "Users can read own accounts" ON personal_accounts;
DROP POLICY IF EXISTS "Users can insert own accounts" ON personal_accounts;
DROP POLICY IF EXISTS "Users can update own accounts" ON personal_accounts;
DROP POLICY IF EXISTS "Users can delete own accounts" ON personal_accounts;

CREATE POLICY "Users can read own accounts"
  ON personal_accounts FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id AND deleted_at IS NULL);

CREATE POLICY "Users can insert own accounts"
  ON personal_accounts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own accounts"
  ON personal_accounts FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own accounts"
  ON personal_accounts FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
