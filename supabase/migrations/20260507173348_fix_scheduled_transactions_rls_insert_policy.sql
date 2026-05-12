/*
  # Fix scheduled_transactions INSERT RLS policy

  The existing INSERT policy had no WITH CHECK clause, causing inserts
  to be silently blocked. Replace it with a proper policy that checks
  auth.uid() = user_id.
*/

DROP POLICY IF EXISTS "Users can insert own scheduled transactions" ON scheduled_transactions;

CREATE POLICY "Users can insert own scheduled transactions"
  ON scheduled_transactions
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);
