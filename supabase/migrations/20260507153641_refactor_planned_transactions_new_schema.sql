/*
  # Refactor planned_transactions — nueva estructura completa

  ## Cambios
  - Agrega columnas nuevas preservando las existentes (no se elimina ningún dato)
  - subcategory_id (FK a subcategories) — nota: el campo original category_id referencia categories (uuid)
  - benefited_id (FK a benefited)
  - origin_account_id / destination_account_id (FK a personal_accounts, uuid)
  - type_transaction_id (FK a transactions_type)
  - type_planned_transaction_id (FK a planned_transactions_type)
  - comments TEXT
  - expense / income NUMERIC (reemplazan al campo `amount` genérico)
  - firts_payment DATE (primera fecha de pago)
  - deadline DATE (fecha límite)
  - repeat BOOLEAN
  - every INTEGER (cada cuánto)
  - interval TEXT (día/semana/mes/año)
  - ends INTEGER (terminar después de X repeticiones)
  - total_amount NUMERIC
  - pac BOOLEAN (pago automático de cuentas)
  - currency TEXT
  - deleted_at TIMESTAMP

  ## Notas
  - Las columnas antiguas (type, amount, description, start_date, end_date,
    repeat_type, repeat_interval) se conservan para compatibilidad con datos existentes.
*/

DO $$
BEGIN
  -- subcategory_id (integer FK a subcategories)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='planned_transactions' AND column_name='subcategory_id') THEN
    ALTER TABLE planned_transactions ADD COLUMN subcategory_id integer REFERENCES subcategories(id) ON UPDATE CASCADE ON DELETE SET NULL;
  END IF;

  -- benefited_id
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='planned_transactions' AND column_name='benefited_id') THEN
    ALTER TABLE planned_transactions ADD COLUMN benefited_id integer REFERENCES benefited(id) ON UPDATE CASCADE ON DELETE SET NULL;
  END IF;

  -- origin_account_id (uuid, misma referencia que personal_accounts)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='planned_transactions' AND column_name='origin_account_id') THEN
    ALTER TABLE planned_transactions ADD COLUMN origin_account_id uuid REFERENCES personal_accounts(id) ON UPDATE CASCADE ON DELETE SET NULL;
  END IF;

  -- destination_account_id
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='planned_transactions' AND column_name='destination_account_id') THEN
    ALTER TABLE planned_transactions ADD COLUMN destination_account_id uuid REFERENCES personal_accounts(id) ON UPDATE CASCADE ON DELETE SET NULL;
  END IF;

  -- type_transaction_id (FK a transactions_type)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='planned_transactions' AND column_name='type_transaction_id') THEN
    ALTER TABLE planned_transactions ADD COLUMN type_transaction_id integer REFERENCES transactions_type(id) ON UPDATE CASCADE ON DELETE SET NULL;
  END IF;

  -- type_planned_transaction_id (FK a planned_transactions_type)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='planned_transactions' AND column_name='type_planned_transaction_id') THEN
    ALTER TABLE planned_transactions ADD COLUMN type_planned_transaction_id integer REFERENCES planned_transactions_type(id) ON UPDATE CASCADE ON DELETE SET NULL;
  END IF;

  -- comments
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='planned_transactions' AND column_name='comments') THEN
    ALTER TABLE planned_transactions ADD COLUMN comments text;
  END IF;

  -- expense
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='planned_transactions' AND column_name='expense') THEN
    ALTER TABLE planned_transactions ADD COLUMN expense numeric;
  END IF;

  -- income
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='planned_transactions' AND column_name='income') THEN
    ALTER TABLE planned_transactions ADD COLUMN income numeric;
  END IF;

  -- firts_payment
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='planned_transactions' AND column_name='firts_payment') THEN
    ALTER TABLE planned_transactions ADD COLUMN firts_payment date;
  END IF;

  -- deadline
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='planned_transactions' AND column_name='deadline') THEN
    ALTER TABLE planned_transactions ADD COLUMN deadline date;
  END IF;

  -- repeat
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='planned_transactions' AND column_name='repeat') THEN
    ALTER TABLE planned_transactions ADD COLUMN repeat boolean DEFAULT false;
  END IF;

  -- every
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='planned_transactions' AND column_name='every') THEN
    ALTER TABLE planned_transactions ADD COLUMN every integer DEFAULT 1;
  END IF;

  -- interval
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='planned_transactions' AND column_name='interval') THEN
    ALTER TABLE planned_transactions ADD COLUMN interval text;
  END IF;

  -- ends
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='planned_transactions' AND column_name='ends') THEN
    ALTER TABLE planned_transactions ADD COLUMN ends integer;
  END IF;

  -- total_amount
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='planned_transactions' AND column_name='total_amount') THEN
    ALTER TABLE planned_transactions ADD COLUMN total_amount numeric;
  END IF;

  -- pac
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='planned_transactions' AND column_name='pac') THEN
    ALTER TABLE planned_transactions ADD COLUMN pac boolean DEFAULT false;
  END IF;

  -- currency
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='planned_transactions' AND column_name='currency') THEN
    ALTER TABLE planned_transactions ADD COLUMN currency text DEFAULT 'CLP';
  END IF;

  -- deleted_at
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='planned_transactions' AND column_name='deleted_at') THEN
    ALTER TABLE planned_transactions ADD COLUMN deleted_at timestamptz;
  END IF;
END $$;
