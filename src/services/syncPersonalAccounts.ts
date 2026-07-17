// syncPersonalAccounts.ts

import { syncEntity } from './sync/syncEntity';
import { PersonalAccountsRepository } from '@/src/repositories/PersonalAccountsRepository';

export async function syncPersonalAccounts() {

    return syncEntity({
        endpoint: 'accounts',
        repository: PersonalAccountsRepository,
    });

}
