// syncSharedBudgets.ts

import { syncEntity } from './sync/syncEntity';
import { SharedBudgetsRepository } from '@/src/repositories/SharedBudgetsRepository';

export async function syncSharedBudgets() {
    console.log('🔄 Sincronizando presupuestos compartidos...');
    return syncEntity({
        endpoint: 'shared-budgets',
        repository: SharedBudgetsRepository,
    });
}
