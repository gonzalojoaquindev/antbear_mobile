import { pullEntity } from './sync/pullEntity';

export async function pullBenefited() {

    return pullEntity({
        endpoint: 'benefited',
        table: 'benefited',
        columns: [
            'id',
            'name',
            'birthday',
            'img',
            'type',
            'created_at',
            'updated_at',
            'deleted_at',
            'sync_status',
            'sync_action',
        ],
    });
}