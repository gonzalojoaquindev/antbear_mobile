import { pullEntity } from './sync/pullEntity';

export async function pullScheduledTransactions() {

    return pullEntity({
        endpoint: 'scheduled-transactions',
        table: 'scheduled_transactions',
        columns: [
            'id',
            'planned_id',
            'transaction_id',
            'repetition',
            'planned_date',
            'comments',
            'notes',
            'executed',
            'executed_at',
            'status',
            'real_amount',
            'real_date',
            'sync_status',
            'sync_action',
        ],
    });
}


/* 
id TEXT PRIMARY KEY NOT NULL,

      planned_id TEXT NOT NULL,
      transaction_id TEXT,

      repetition INTEGER,

      planned_date TEXT NOT NULL,

      comments TEXT,
      notes TEXT,

      executed INTEGER DEFAULT 0,

      executed_at TEXT,

      status TEXT DEFAULT 'pending',

      real_amount REAL,
      real_date TEXT,

      sync_status TEXT,
      sync_action TEXT,

      created_at TEXT,
      updated_at TEXT,
      deleted_at TEXT,

      FOREIGN KEY (planned_id) REFERENCES planned_transactions(id),
      FOREIGN KEY (transaction_id) REFERENCES transactions(id)
*/