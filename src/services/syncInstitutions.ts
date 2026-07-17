

import { syncEntity } from './sync/syncEntity';

import { InstitutionsRepository } from '@/src/repositories/InstitutionsRepository';

export async function syncInstitutions() {
    return syncEntity({
        endpoint: 'institutions',
        repository: InstitutionsRepository,
    });

}