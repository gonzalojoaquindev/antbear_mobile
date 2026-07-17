import { pullEntity } from './sync/pullEntity';

export async function pullSubcategories() {

    return pullEntity({
        endpoint: 'subcategories',
        table: 'subcategories',
        columns: [
            'id',
            'category_id',
            'icon',
            'name',
            'description',
            'sync_status',
            'sync_action',
        ],
    });
}

/* 
category_id TEXT,
        icon TEXT,
        name TEXT,
        description TEXT,
        sync_status TEXT,
        sync_action TEXT,
        created_at TEXT,
        updated_at TEXT,
        deleted_at TEXT,
*/