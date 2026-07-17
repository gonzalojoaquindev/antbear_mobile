import { pullEntity } from './sync/pullEntity';

export async function pullInstitutions() {

    return pullEntity({
        endpoint: 'institutions',
        table: 'institutions',
        columns: [
            'id',
            'name',
            'avatar',
            'color',
            'country',
            'sync_status',
            'sync_action',
        ],
    });
}
