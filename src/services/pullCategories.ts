import { pullEntity } from './sync/pullEntity';

export async function pullCategories() {

    return pullEntity({
        endpoint: 'categories',
        table: 'categories',
        columns: [
            'id',
            'color',
            'icon',
            'name',
            'description',
            'sync_status',
            'sync_action',
        ],
    });
}

