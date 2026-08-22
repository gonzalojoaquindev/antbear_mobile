import { syncTransactions } from '../syncTransactions';
import { syncPlannedTransactions } from '../syncPlannedTransactions';
import { syncScheduledTransactions } from '../syncScheduledTransactions';
import { syncCategories } from '../syncCategories';
import { syncSubcategories } from '../syncSubcategories';
import { syncBenefited } from '../syncBenefited';
import { syncInstitutions } from '../syncInstitutions';
import { syncPersonalAccounts } from '../syncPersonalAccounts';
import { syncBudgets } from '../syncBudgets';
import { syncSharedBudgets } from '../syncSharedBudgets';
import { syncSharedBudgetMembers } from '../syncSharedBudgetMembers';

let isSyncing = false;

export async function syncAllPending() {
    if (isSyncing) {
        console.log('🔁 Sincronización pendiente ya en progreso, omitiendo llamada duplicada');
        return;
    }

    isSyncing = true;
    try {
        console.log('🔁 Iniciando sincronización de pendientes');
        await syncCategories();
        await syncSubcategories();
        await syncBenefited();
        await syncInstitutions();
        await syncPersonalAccounts();
        await syncPlannedTransactions();
        await syncScheduledTransactions();
        await syncTransactions();
        await syncBudgets();
        await syncSharedBudgets();
        await syncSharedBudgetMembers();
        console.log('✅ Sincronización pendiente completada');
    } finally {
        isSyncing = false;
    }
}
