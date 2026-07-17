import { pullEntity } from './sync/pullEntity';

export async function pullPersonalAccounts(token: string) {
    console.log('TOKEN PERSONAL ACCOUNTS:', token);

    return pullEntity({
        token,
        endpoint: 'accounts',
        table: 'personal_accounts',
        columns: [
            'id',
            'institution_id',
            'user_id',
            'type_id',
            'name',
            'color',
            'debit',
            'credit_limit',
            'credit_used',
            'available_credit',
            'payment_date',
            'start_billed_period',
            'end_billed_period',
            'available_total',
            'balance',
            'sync_status',
            'sync_action',
        ],
    });
}
/* 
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
*/