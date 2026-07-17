import { pullEntity } from './sync/pullEntity';

export async function pullTransactions() {

    return pullEntity({
        endpoint: 'transactions',
        table: 'transactions',
        columns: [
            'id',
            'origin_account_id',
            'destination_account_id',
            'category_id',
            'user_id',
            'benefited_id',
            'type_id',
            'subcategory_id',
            'currency_id',
            'is_transfer',
            'scheduled_id',
            'comments',
            'description',
            'scheduled',
            'paid_at',
            'date',
            'amount',
            'sync_status',
            'sync_action',
        ],
    });
}

