export const SYNC_ENTITIES = {
    categories: {
        endpoint: 'categories',
        table: 'categories',
        columns: ['id', 'name', 'icon', 'color', 'description'],
    },

    currencies: {
        endpoint: 'currencies',
        table: 'currencies',
        columns: ['id', 'code', 'name', 'symbol', 'flag', 'is_default'],
    },
    subcategories: {
        endpoint: 'subcategories',
        table: 'subcategories',
        columns: ['id', 'name', 'category_id', 'icon', 'description'],
    },

    institutions: {
        endpoint: 'institutions',
        table: 'institutions',
        columns: ['id', 'name', 'avatar', 'country', 'color', 'type', 'name', 'website', 'phone'],
    },

    system_types: {
        endpoint: 'system-types',
        table: 'system_types',
        columns: [
            'id',
            'group_name',
            'code',
            'name',
            'description'
        ]
    },

    countries: {
        endpoint: 'countries',
        table: 'countries',
        columns: ['id', 'code', 'name', 'flag', 'currency_code'],
    },

    personal_accounts: {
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
        ],
    },

    benefited: {
        endpoint: 'benefited',
        table: 'benefited',
        columns: ['id', 'user_id', 'name', 'birthday', 'img', 'type']
    },

    planned_transactions: {
        endpoint: 'planned-transactions',
        table: 'planned_transactions',
        columns: [
            'id',
            'user_id',
            'category_id',
            'subcategory_id',
            'benefited_id',
            'origin_account_id',
            'destination_account_id',
            'type_planned_transaction_id',
            'type_transaction_id',
            'currency_id',
            'title',
            'notes',
            'first_payment',
            'deadline',
            'is_recurrent',
            'every',
            'amount',
            'interval',
            'ends',
            'total_amount',
            'pac',
            'execution_date',
            'already_paid_installments',
        ],

    },
    transactions: {
        endpoint: 'transactions',
        table: 'transactions',
        columns: [
            'id',
            'user_id',
            'origin_account_id',
            'destination_account_id',
            'category_id',
            'subcategory_id',
            'benefited_id',
            'type_id',
            'scheduled_id',
            'currency_id',
            'title',
            'notes',
            'execution_date',
            'amount',
            'scheduled',
        ],
    }, scheduled_transactions: {
        endpoint: 'scheduled-transactions',
        table: 'scheduled_transactions',
        columns: [
            'id',
            'planned_id',
            'scheduled_date',
            'repetition',
            'title',
            'notes',
            'executed',
            'execution_date',
            'status',
            'settled_transaction_id',
        ],
    },

    budgets: {
        endpoint: 'budgets',
        table: 'budgets',
        columns: [
            'id',
            'user_id',
            'category_id',
            'subcategory_id',
            'origin_account_id',
            'period_year',
            'period_month',
            'amount',
            'notes',
        ],
    },

    shared_budgets: {
        endpoint: 'shared-budgets',
        table: 'shared_budgets',
        columns: [
            'id',
            'owner_id',
            'name',
            'category_id',
            'subcategory_id',
            'origin_account_id',
            'period_year',
            'period_month',
            'target_amount',
            'currency',
            'notes',
        ],
    },

    // Trae también las filas de los demás miembros de cada presupuesto
    // compartido al que pertenezco (ver GET /shared-budget-members/changes
    // en el backend) — no solo las mías, a propósito.
    shared_budget_members: {
        endpoint: 'shared-budget-members',
        table: 'shared_budget_members',
        columns: [
            'id',
            'shared_budget_id',
            'user_id',
            'user_name',
            'user_email',
            'expected_amount',
            'status',
            'invited_by',
        ],
    },

    bank_connections: {
        endpoint: 'bank-connections',
        table: 'bank_connections',
        columns: [
            'id',
            'user_id',
            'personal_account_id',
            'institution_code',
            'fintoc_account_id',
            'account_name',
            'account_number',
            'account_type',
            'status',
            'last_synced_at',
        ],
    },

    imported_movements: {
        endpoint: 'imported-movements',
        table: 'imported_movements',
        columns: [
            'id',
            'bank_connection_id',
            'user_id',
            'fintoc_movement_id',
            'amount',
            'currency',
            'description',
            'movement_type',
            'transaction_date',
            'fintoc_status',
            'match_status',
            'matched_scheduled_id',
            'created_transaction_id',
        ],
    },

};

export const SYSTEM_COLUMNS = [
    'sync_status',
    'sync_action',
    'created_at',
    'updated_at',
    'deleted_at'
]