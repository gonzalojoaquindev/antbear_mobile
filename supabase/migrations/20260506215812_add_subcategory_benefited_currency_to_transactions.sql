/*
  # Add subcategory_id, benefited_id and currency to transactions

  ## Changes
  - Add subcategory_id (FK to subcategories)
  - Add benefited_id (FK to benefited)
  - Add currency text column (defaults to 'CLP')
*/

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='transactions' AND column_name='subcategory_id') THEN
    ALTER TABLE transactions ADD COLUMN subcategory_id integer REFERENCES subcategories(id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='transactions' AND column_name='benefited_id') THEN
    ALTER TABLE transactions ADD COLUMN benefited_id integer REFERENCES benefited(id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='transactions' AND column_name='currency') THEN
    ALTER TABLE transactions ADD COLUMN currency text DEFAULT 'CLP';
  END IF;
END $$;
