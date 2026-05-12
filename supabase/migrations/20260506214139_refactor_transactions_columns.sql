/*
  # Refactor transactions table for 3 real-money types

  ## Changes
  - Add origin_account_id (migrated from account_id)
  - Add type_id integer: 1=Gasto, 2=Ingreso, 3=Transferencia
  - Add income numeric column
  - Add expense numeric column
  - Migrate existing data: account_id → origin_account_id, amount → expense/income based on type
  - Keep account_id as alias (nullable) for backwards compat reads

  ## Column semantics
  - Gasto      (type_id=1): origin_account_id set, expense set, income null
  - Ingreso    (type_id=2): destination_account_id set, income set, expense null
  - Transferencia (type_id=3): both account ids set, expense set

  Note: account_id column is kept (nullable) to avoid breaking existing FK references.
*/

-- Add new columns
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='transactions' AND column_name='origin_account_id') THEN
    ALTER TABLE transactions ADD COLUMN origin_account_id uuid REFERENCES personal_accounts(id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='transactions' AND column_name='type_id') THEN
    ALTER TABLE transactions ADD COLUMN type_id integer;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='transactions' AND column_name='income') THEN
    ALTER TABLE transactions ADD COLUMN income numeric;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='transactions' AND column_name='expense') THEN
    ALTER TABLE transactions ADD COLUMN expense numeric;
  END IF;
END $$;

-- Migrate existing data
-- Map legacy type codes to new type_id and columns
UPDATE transactions SET
  origin_account_id = account_id,
  type_id = CASE
    WHEN type IN ('IDD') THEN 2
    WHEN type IN ('TEC') THEN 3
    ELSE 1
  END,
  expense = CASE WHEN type NOT IN ('IDD') THEN amount ELSE NULL END,
  income  = CASE WHEN type IN ('IDD') THEN amount ELSE NULL END
WHERE origin_account_id IS NULL;

-- Make account_id nullable (keep for legacy)
ALTER TABLE transactions ALTER COLUMN account_id DROP NOT NULL;
