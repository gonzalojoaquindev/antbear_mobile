import * as SQLite from 'expo-sqlite';
import * as FileSystem from 'expo-file-system';

export const db = SQLite.openDatabaseSync('antbear.db');

export async function initDB() {
  /* try {
    const dbPath = `${FileSystem.documentDirectory}SQLite/antbear.db`;

    const info = await FileSystem.getInfoAsync(dbPath);
    console.log('DB existe?', info);

    if (info.exists) {
      await FileSystem.deleteAsync(dbPath);
      console.log('🧨 Base eliminada');
    }
  } catch (err) {
    console.error(err);
  } */
  /*   await db.execAsync(`PRAGMA foreign_keys = OFF;`); */

  /*   await SQLite.deleteDatabaseAsync('antbear.db'); */

  /* console.log('🔥 Intentando eliminar system_types'); */

  console.log('🔧 Inicializando base de datos...');
  /*   await db.execAsync(`DROP TABLE IF EXISTS system_types;`); */

  /*   // Drop tables in reverse dependency order to avoid FK constraint errors
    await db.execAsync(`DROP TABLE IF EXISTS transactions;`);
    await db.execAsync(`DROP TABLE IF EXISTS countries;`);
    await db.execAsync(`DROP TABLE IF EXISTS scheduled_transactions;`);
    await db.execAsync(`DROP TABLE IF EXISTS planned_transactions;`);
    await db.execAsync(`DROP TABLE IF EXISTS benefited;`);
    await db.execAsync(`DROP TABLE IF EXISTS personal_accounts;`);
    await db.execAsync(`DROP TABLE IF EXISTS subcategories;`);
    await db.execAsync(`DROP TABLE IF EXISTS categories;`);
    await db.execAsync(`DROP TABLE IF EXISTS institutions;`); */
  /* console.log('🧨 DROPS ejecutados'); */

  await db.execAsync(`PRAGMA foreign_keys = ON;`);

  /*   const tables = await db.getAllAsync(`
    SELECT name FROM sqlite_master WHERE type = 'table'
  `);
  
    console.log('📦 Tablas después de DROP:', tables); */

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS system_types(
      id TEXT PRIMARY KEY NOT NULL,
      group_name TEXT NOT NULL,
      code TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      sync_status TEXT,
      sync_action TEXT,
      created_at TEXT,
      updated_at TEXT,
      deleted_at TEXT
       );

      `)
  console.log('✅ Tabla SYSTEM TYPES creada');





  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS benefited(
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT,
    name TEXT,
    birthday TEXT,
    img TEXT,
    type TEXT,
    sync_status TEXT,
    sync_action TEXT,
    created_at TEXT,
    updated_at TEXT,
    deleted_at TEXT
  );
  `);
  console.log('✅ Tabla benefited2.0 creada');

  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_benefited_user_id
    ON benefited(user_id);
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS countries(
    id TEXT PRIMARY KEY NOT NULL,
    currency_id TEXT,
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    flag TEXT,
    sync_status TEXT,
    sync_action TEXT,
    created_at TEXT,
    updated_at TEXT,
    deleted_at TEXT
  );
  `);
  console.log('✅ Tabla countries creada');

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS currencies(
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT,
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    symbol TEXT,
    flag TEXT,
    is_default INTEGER DEFAULT 0,
    sync_status TEXT,
    sync_action TEXT,
    created_at TEXT,
    updated_at TEXT,
    deleted_at TEXT
  );
  `);
  console.log('✅ Tabla currencies creada');

  await db.execAsync(`
        CREATE TABLE IF NOT EXISTS categories(
    id TEXT PRIMARY KEY NOT NULL,
    color TEXT,
    icon TEXT,
    name TEXT,
    description TEXT,
    sync_status TEXT,
    sync_action TEXT,
    created_at TEXT,
    updated_at TEXT,
    deleted_at TEXT
  );
  `);
  console.log('✅ Tabla categories creada');

  await db.execAsync(`
      CREATE TABLE IF NOT EXISTS subcategories(
    id TEXT PRIMARY KEY NOT NULL,
    category_id TEXT,
    icon TEXT,
    name TEXT,
    description TEXT,
    sync_status TEXT,
    sync_action TEXT,
    created_at TEXT,
    updated_at TEXT,
    deleted_at TEXT,
    FOREIGN KEY(category_id) REFERENCES categories(id)
  );

  `);
  console.log('✅ Tabla subcategories creada');

  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_subcategories_category_id
    ON subcategories(category_id);
  `);

  await db.execAsync(`
      CREATE TABLE IF NOT EXISTS institutions(
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    avatar TEXT,
    type TEXT,
    color TEXT,
    country TEXT,
    website TEXT,
    phone TEXT,
    sync_status TEXT,
    sync_action TEXT,
    created_at TEXT,
    updated_at TEXT,
    deleted_at TEXT
  );
  `);
  console.log('✅ Tabla institutions creada');



  /*   await db.execAsync(`
      CREATE TABLE IF NOT EXISTS personal_accounts_types(
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    description TEXT
  );
  `); */



  /* Tabla personal accounts----------------------------------------- */
  await db.execAsync(`
      CREATE TABLE IF NOT EXISTS personal_accounts(
    id TEXT PRIMARY KEY NOT NULL,
    institution_id TEXT,
    user_id TEXT,
    type_id TEXT,
    name TEXT NOT NULL,
    color TEXT,
    debit REAL,
    credit_limit REAL,
    credit_used REAL,
    available_credit REAL,
    payment_date INTEGER,
    start_billed_period INTEGER,
    end_billed_period INTEGER,
    available_total REAL,
    balance REAL NOT NULL,

    sync_status TEXT,
    sync_action TEXT,
    created_at TEXT,
    updated_at TEXT,
    deleted_at TEXT,

    FOREIGN KEY(institution_id) REFERENCES institutions(id),
    FOREIGN KEY(type_id) REFERENCES system_types(id)
  );
  `);
  console.log('✅ Tabla personal_accounts creada');


  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_personal_accounts_user_id
    ON personal_accounts(user_id);
  `);


  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS planned_transactions(
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT,
    category_id TEXT,
    subcategory_id TEXT,
    benefited_id TEXT,
    origin_account_id TEXT,
    destination_account_id TEXT,
    type_transaction_id TEXT,
    type_planned_transaction_id TEXT,
    currency_id TEXT DEFAULT 'CLP',
    notes TEXT,
    title TEXT,
    first_payment TEXT,
    deadline TEXT,
    is_recurrent INTEGER DEFAULT 0,
    every INTEGER,
    amount REAL DEFAULT 0,
    interval TEXT,
    ends INTEGER,
    total_amount REAL DEFAULT 0,
    pac INTEGER DEFAULT 0,
    execution_date TEXT,
    sync_status TEXT,
    sync_action TEXT,
    created_at TEXT,
    updated_at TEXT,
    deleted_at TEXT,

    FOREIGN KEY(category_id) REFERENCES categories(id),
    FOREIGN KEY(subcategory_id) REFERENCES subcategories(id),
    FOREIGN KEY(benefited_id) REFERENCES benefited(id),
    FOREIGN KEY(origin_account_id) REFERENCES personal_accounts(id),
    FOREIGN KEY(destination_account_id) REFERENCES personal_accounts(id),
    FOREIGN KEY(type_planned_transaction_id) REFERENCES system_types(id),
    FOREIGN KEY(type_transaction_id) REFERENCES system_types(id)
  );
  `);

  console.log('✅ Tabla planned_transactions creada');

  /* const pending = await db.getAllAsync(`
  SELECT * FROM planned_transactions WHERE sync_status = 'pending'
    `);

  console.log('📤 planned pendientes después de init:', pending); */

  /*  await db.execAsync(`
     CREATE INDEX IF NOT EXISTS idx_planned_transactions_user_id
     ON planned_transactions(user_id);
   `); */

  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_planned_transactions_date
    ON planned_transactions(execution_date);
  `);
  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_planned_transactions_subcategory
    ON planned_transactions(subcategory_id);
  `);

  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_planned_transactions_origin
    ON planned_transactions(origin_account_id);
  `);




  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS scheduled_transactions(
    id TEXT PRIMARY KEY NOT NULL,
    planned_id TEXT NOT NULL,
    repetition INTEGER,
    scheduled_date TEXT NOT NULL,
    title TEXT,
    notes TEXT,
    executed INTEGER DEFAULT 0,
    execution_date TEXT,
    status TEXT DEFAULT 'pending',
    settled_transaction_id TEXT,

    sync_status TEXT,
    sync_action TEXT,
    created_at TEXT,
    updated_at TEXT,
    deleted_at TEXT,
    FOREIGN KEY(planned_id) REFERENCES planned_transactions(id)
  );

  `);

  // Migración para instalaciones que ya tenían `scheduled_transactions` sin
  // esta columna (soporta "pago total de cuotas restantes" — ver
  // payOffRemainingInstallments). Mismo patrón que budgets/planned_transactions.
  try {
    await db.execAsync(`ALTER TABLE scheduled_transactions ADD COLUMN settled_transaction_id TEXT;`);
  } catch (err) {
    // "duplicate column name" es esperado si ya se había agregado antes.
  }

  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_scheduled_transactions_status
    ON scheduled_transactions(status);
  `);

  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_scheduled_transactions_planned_id
    ON scheduled_transactions(planned_id);
  `);
  console.log('✅ Tabla scheduled_transactions creada');


  /* try {
    await db.execAsync(`DROP TABLE IF EXISTS transactions; `);
    console.log('✅ transactions eliminada');
  } catch (err) {
    console.error('❌ No pude eliminar transactions', err);
  } */


  /* Tabla transactions ------------------------------- */
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS transactions(
    id TEXT PRIMARY KEY NOT NULL,
    origin_account_id TEXT,
    destination_account_id TEXT,
    category_id TEXT,
    subcategory_id TEXT,
    user_id TEXT,
    benefited_id TEXT,
    type_id TEXT,
    scheduled_id TEXT,
    currency_id TEXT  DEFAULT 'CLP',
    notes TEXT,
    title TEXT,
    scheduled INTEGER DEFAULT 0,
    paid_at TEXT,
    execution_date TEXT,
    amount REAL NOT NULL DEFAULT 0,
    sync_status TEXT,
    sync_action TEXT,
    created_at TEXT,
    updated_at TEXT,
    deleted_at TEXT,
    FOREIGN KEY(origin_account_id) REFERENCES personal_accounts(id),
    FOREIGN KEY(destination_account_id) REFERENCES personal_accounts(id),
    FOREIGN KEY(category_id) REFERENCES categories(id),
    FOREIGN KEY(subcategory_id) REFERENCES subcategories(id),
    FOREIGN KEY(benefited_id) REFERENCES benefited(id),
    FOREIGN KEY(scheduled_id) REFERENCES scheduled_transactions(id),
    FOREIGN KEY(type_id) REFERENCES system_types(id)
  );
  `);
  console.log('✅ Tabla transactions creada');

  /* Tabla budgets ------------------------------- */
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS budgets(
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT,
    category_id TEXT,
    subcategory_id TEXT,
    origin_account_id TEXT,
    period_year INTEGER NOT NULL,
    period_month INTEGER NOT NULL,
    amount REAL NOT NULL DEFAULT 0,
    notes TEXT,
    sync_status TEXT,
    sync_action TEXT,
    created_at TEXT,
    updated_at TEXT,
    deleted_at TEXT,
    FOREIGN KEY(category_id) REFERENCES categories(id)
  );
  `);
  console.log('✅ Tabla budgets creada');

  // Migración para instalaciones que ya tenían `budgets` sin estas columnas
  // (no hay mecanismo de versionado de esquema todavía: se intenta agregar
  // y se ignora el error si ya existen).
  for (const column of ['subcategory_id TEXT', 'origin_account_id TEXT']) {
    try {
      await db.execAsync(`ALTER TABLE budgets ADD COLUMN ${column};`);
    } catch (err) {
      // "duplicate column name" es esperado si ya se había agregado antes.
    }
  }

  // Cuotas ya pagadas antes de registrar la planificación en Antbear (ver
  // generateScheduledTransactions): no generan scheduled_transactions ni
  // afectan saldos, solo corren la numeración/fecha de la primera cuota
  // real. Migración igual que budgets arriba, para instalaciones existentes.
  try {
    await db.execAsync(`ALTER TABLE planned_transactions ADD COLUMN already_paid_installments INTEGER DEFAULT 0;`);
  } catch (err) {
    // "duplicate column name" es esperado si ya se había agregado antes.
  }

  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_budgets_user_period
    ON budgets(user_id, period_year, period_month);
  `);

  /* Tabla shared_budgets ------------------------------- */
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS shared_budgets(
    id TEXT PRIMARY KEY NOT NULL,
    owner_id TEXT,
    name TEXT NOT NULL,
    category_id TEXT,
    subcategory_id TEXT,
    origin_account_id TEXT,
    period_year INTEGER NOT NULL,
    period_month INTEGER NOT NULL,
    target_amount REAL NOT NULL DEFAULT 0,
    currency TEXT DEFAULT 'CLP',
    notes TEXT,
    sync_status TEXT,
    sync_action TEXT,
    created_at TEXT,
    updated_at TEXT,
    deleted_at TEXT,
    FOREIGN KEY(category_id) REFERENCES categories(id)
  );
  `);
  console.log('✅ Tabla shared_budgets creada');

  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_shared_budgets_period
    ON shared_budgets(period_year, period_month);
  `);

  /* Tabla shared_budget_members ------------------------------- */
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS shared_budget_members(
    id TEXT PRIMARY KEY NOT NULL,
    shared_budget_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    user_name TEXT,
    user_email TEXT,
    expected_amount REAL,
    status TEXT NOT NULL DEFAULT 'invited',
    invited_by TEXT,
    sync_status TEXT,
    sync_action TEXT,
    created_at TEXT,
    updated_at TEXT,
    deleted_at TEXT,
    FOREIGN KEY(shared_budget_id) REFERENCES shared_budgets(id)
  );
  `);
  console.log('✅ Tabla shared_budget_members creada');

  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_shared_budget_members_budget
    ON shared_budget_members(shared_budget_id);
  `);

  await db.execAsync(`
    DROP VIEW IF EXISTS scheduled_vs_real;

    CREATE VIEW scheduled_vs_real AS
SELECT
    st.id,

    pt.user_id,

    t.origin_account_id,
    t.destination_account_id,

    st.title AS description,

    st.scheduled_date AS planned_date,
    pt.amount AS planned_amount,

    t.amount AS real_amount,
    t.execution_date AS real_date_day,

    -- Estado calculado automáticamente
    CASE
        WHEN t.id IS NOT NULL THEN 'paid'
        WHEN date(st.scheduled_date) < date('now') THEN 'overdue'
        ELSE 'pending'
    END AS status,

    -- Diferencia de monto
    CASE
        WHEN t.amount IS NOT NULL
        THEN t.amount - pt.amount
        ELSE NULL
    END AS amount_difference,

    -- Diferencia de días
    CASE
        WHEN t.execution_date IS NOT NULL
        THEN CAST(julianday(t.execution_date) - julianday(st.scheduled_date) AS INTEGER)
        ELSE NULL
    END AS days_difference,

    -- Cumplimiento (%)
    CASE
        WHEN t.amount IS NOT NULL
             AND pt.amount > 0
        THEN ROUND((t.amount * 100.0) / pt.amount, 1)
        ELSE NULL
    END AS compliance_percentage

FROM scheduled_transactions st

LEFT JOIN planned_transactions pt
    ON st.planned_id = pt.id

LEFT JOIN transactions t
    ON t.scheduled_id = st.id;
    `);

  /* Tabla bank_connections ------------------------------- */
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS bank_connections(
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT,
    personal_account_id TEXT,
    institution_code TEXT,
    fintoc_account_id TEXT,
    account_name TEXT,
    account_number TEXT,
    account_type TEXT,
    status TEXT DEFAULT 'active',
    last_synced_at TEXT,
    sync_status TEXT,
    sync_action TEXT,
    created_at TEXT,
    updated_at TEXT,
    deleted_at TEXT
  );
  `);
  console.log('✅ Tabla bank_connections creada');

  /* Tabla imported_movements ------------------------------- */
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS imported_movements(
    id TEXT PRIMARY KEY NOT NULL,
    bank_connection_id TEXT NOT NULL,
    user_id TEXT,
    fintoc_movement_id TEXT,
    amount REAL,
    currency TEXT DEFAULT 'CLP',
    description TEXT,
    movement_type TEXT,
    transaction_date TEXT,
    fintoc_status TEXT,
    match_status TEXT DEFAULT 'unmatched',
    matched_scheduled_id TEXT,
    created_transaction_id TEXT,
    sync_status TEXT,
    sync_action TEXT,
    created_at TEXT,
    updated_at TEXT,
    deleted_at TEXT,
    FOREIGN KEY(bank_connection_id) REFERENCES bank_connections(id)
  );
  `);
  console.log('✅ Tabla imported_movements creada');

  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_imported_movements_match_status
    ON imported_movements(match_status);
  `);

  /*  await db.execAsync(`
     CREATE INDEX IF NOT EXISTS idx_transactions_origin_account
     ON transactions(origin_account_id);
  `);
 
   await db.execAsync(`
     CREATE INDEX IF NOT EXISTS idx_transactions_destination_account
     ON transactions(destination_account_id);
  `);
  */
  /* const tables = await db.getAllAsync(`
    SELECT name, sql
    FROM sqlite_master
    WHERE name = 'system_types'
    `);

  console.log('📦 Tablas system_types:', tables);
 */
}
