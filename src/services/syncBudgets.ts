// syncBudgets.ts

import { syncEntity } from './sync/syncEntity';

import { BudgetsRepository } from '@/src/repositories/BudgetsRepository';

export async function syncBudgets() {
    console.log('🔄 Sincronizando presupuestos...');
    return syncEntity({
        endpoint: 'budgets',
        repository: BudgetsRepository,
    });

}
