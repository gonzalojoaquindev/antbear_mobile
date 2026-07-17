import { syncEntity } from './sync/syncEntity';
import { TransactionsRepository } from '@/src/repositories/TransactionsRepository';

export async function syncTransactions() {
    return syncEntity({
        endpoint: 'transactions',
        repository: TransactionsRepository,
    });

}