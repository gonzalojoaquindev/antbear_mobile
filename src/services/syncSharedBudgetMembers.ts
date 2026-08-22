// syncSharedBudgetMembers.ts

import { syncEntity } from './sync/syncEntity';
import { SharedBudgetMembersRepository } from '@/src/repositories/SharedBudgetMembersRepository';

export async function syncSharedBudgetMembers() {
    console.log('🔄 Sincronizando miembros de presupuestos compartidos...');
    return syncEntity({
        endpoint: 'shared-budget-members',
        repository: SharedBudgetMembersRepository,
    });
}
