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

    CREATE TABLE public.personal_accounts_types (
    id integer NOT NULL,
    name text NOT NULL,
    description text,
    id id DEFAULT gen_random_id()
);
*/