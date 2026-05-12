/*
  # Make legacy NOT NULL columns nullable in planned_transactions

  The new schema uses separate fields (expense/income, firts_payment, etc.)
  so the old required columns (description, amount, start_date, repeat_type)
  should accept NULL to allow inserts from the new form.
*/

ALTER TABLE planned_transactions
  ALTER COLUMN description DROP NOT NULL,
  ALTER COLUMN amount      DROP NOT NULL,
  ALTER COLUMN start_date  DROP NOT NULL,
  ALTER COLUMN repeat_type DROP NOT NULL;
