/*
  # Enrich personal_accounts_type and add FK to personal_accounts

  1. Add columns to personal_accounts_type:
     - is_credit (boolean) — distinguishes credit-based accounts
     - icon (text) — emoji icon per type
     - color (text) — default color hint

  2. Update existing 5 rows with icon, color and is_credit flag

  3. Add FK constraint: personal_accounts.type_id → personal_accounts_type.id

  4. Enable RLS + read policy if not already present
*/

-- Add missing columns
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'personal_accounts_type' AND column_name = 'is_credit') THEN
    ALTER TABLE personal_accounts_type ADD COLUMN is_credit boolean NOT NULL DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'personal_accounts_type' AND column_name = 'icon') THEN
    ALTER TABLE personal_accounts_type ADD COLUMN icon text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'personal_accounts_type' AND column_name = 'color') THEN
    ALTER TABLE personal_accounts_type ADD COLUMN color text DEFAULT '#3B82F6';
  END IF;
END $$;

-- Update existing rows with enriched data
UPDATE personal_accounts_type SET is_credit = false, icon = '🏦', color = '#3B82F6' WHERE id = 1; -- Débito
UPDATE personal_accounts_type SET is_credit = true,  icon = '💳', color = '#F59E0B' WHERE id = 2; -- Crédito
UPDATE personal_accounts_type SET is_credit = false, icon = '🏧', color = '#10B981' WHERE id = 3; -- Ahorro
UPDATE personal_accounts_type SET is_credit = false, icon = '💵', color = '#84CC16' WHERE id = 4; -- Efectivo
UPDATE personal_accounts_type SET is_credit = true,  icon = '📊', color = '#EF4444' WHERE id = 5; -- Línea de crédito

-- Enable RLS
ALTER TABLE personal_accounts_type ENABLE ROW LEVEL SECURITY;

-- Read policy (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'personal_accounts_type' AND policyname = 'Anyone can read account types'
  ) THEN
    EXECUTE 'CREATE POLICY "Anyone can read account types" ON personal_accounts_type FOR SELECT TO authenticated USING (true)';
  END IF;
END $$;

-- Add FK from personal_accounts.type_id → personal_accounts_type.id
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'personal_accounts_type_id_fkey'
      AND table_name = 'personal_accounts'
  ) THEN
    ALTER TABLE personal_accounts
      ADD CONSTRAINT personal_accounts_type_id_fkey
      FOREIGN KEY (type_id) REFERENCES personal_accounts_type(id);
  END IF;
END $$;
