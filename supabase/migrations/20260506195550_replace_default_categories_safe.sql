/*
  # Replace default categories (safe)

  1. Nullifies category_id in transactions and planned_transactions that reference default categories
  2. Deletes subcategories of default categories
  3. Deletes all default categories
  4. Inserts the new 10 default categories with emoji icons and distinct colors:
     Casa, Estudios, Transporte, Salud, Servicios, Automóvil, Ahorro, Compras, Vida, Ingreso
*/

-- Detach references in transactions
UPDATE transactions
SET category_id = NULL
WHERE category_id IN (SELECT id FROM categories WHERE is_default = true);

-- Detach references in planned_transactions
UPDATE planned_transactions
SET category_id = NULL
WHERE category_id IN (SELECT id FROM categories WHERE is_default = true);

-- Remove subcategories
DELETE FROM subcategories
WHERE category_id IN (SELECT id FROM categories WHERE is_default = true);

-- Remove old default categories
DELETE FROM categories WHERE is_default = true;

-- Insert new default categories
INSERT INTO categories (name, icon, color, type, is_default) VALUES
  ('Casa',        '🏠', '#0EA5E9', 'expense', true),
  ('Estudios',    '📚', '#8B5CF6', 'expense', true),
  ('Transporte',  '🚌', '#F59E0B', 'expense', true),
  ('Salud',       '🏥', '#EF4444', 'expense', true),
  ('Servicios',   '⚡', '#F97316', 'expense', true),
  ('Automóvil',   '🚗', '#10B981', 'expense', true),
  ('Ahorro',      '🦺', '#06B6D4', 'expense', true),
  ('Compras',     '🛍️', '#EC4899', 'expense', true),
  ('Vida',        '🌿', '#84CC16', 'expense', true),
  ('Ingreso',     '💼', '#14B8A6', 'income',  true);
