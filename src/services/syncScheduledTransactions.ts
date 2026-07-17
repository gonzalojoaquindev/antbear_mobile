import { syncEntity } from './sync/syncEntity';
import { ScheduledTransactionsRepository } from '@/src/repositories/ScheduledTransactionsRepository';

export async function syncScheduledTransactions() {
    return syncEntity({
        endpoint: 'scheduled-transactions',
        repository: ScheduledTransactionsRepository,
    });

}