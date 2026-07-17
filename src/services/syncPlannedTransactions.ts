import { syncEntity } from './sync/syncEntity';
import { PlannedTransactionsRepository } from '@/src/repositories/PlannedTransactionsRepository';

export async function syncPlannedTransactions() {
    return syncEntity({
        endpoint: 'planned-transactions',
        repository: PlannedTransactionsRepository,
    });

}