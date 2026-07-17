// src/services/syncBenefited.ts

import { syncEntity } from './sync/syncEntity';
import { BenefitedRepository } from '@/src/repositories/BenefitedRepository';

export async function syncBenefited() {

    return syncEntity({
        endpoint: 'benefited',
        repository: BenefitedRepository,
    });

}