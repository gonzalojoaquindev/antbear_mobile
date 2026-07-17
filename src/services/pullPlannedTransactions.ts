import { pullEntity } from './sync/pullEntity';

export async function pullPlannedTransactions() {

    return pullEntity({
        endpoint: 'planned-transactions',
        table: 'planned_transactions',
        columns: [
            'id',
            'category_id',
            'user_id',
            'benefited_id',
            'origin_account_id',
            'destination_account_id',
            'type_transaction_id',
            'type_planned_transaction_id',
            'comments',
            'description',
            'first_payment',
            'deadline',
            'date',
            'repeat',
            'every_value',
            'interval_type',
            'ends',
            'total_amount',
            'amount',
            'pac',
            'currency',
            'sync_status',
            'sync_action',
        ],
    });
}

/* 
id TEXT PRIMARY KEY NOT NULL,
      category_id TEXT,
      user_id TEXT NOT NULL,
      benefited_id TEXT,
      origin_account_id TEXT,
        ],
    });
}

/* 
id TEXT PRIMARY KEY NOT NULL,
      category_id TEXT,
      user_id TEXT NOT NULL,
      benefited_id TEXT,
      origin_account_id TEXT,
      destination_account_id TEXT,
      type_transaction_id TEXT,
      type_planned_transaction_id TEXT,
      comments TEXT,
      description TEXT,
      first_payment TEXT,
      deadline TEXT,
      date TEXT,
      repeat INTEGER DEFAULT 0,
      every_value INTEGER,
      interval_type TEXT,
      ends INTEGER,

      total_amount REAL DEFAULT 0,
      amount REAL DEFAULT 0,

      pac INTEGER DEFAULT 0,

      currency TEXT DEFAULT 'CLP',

*/