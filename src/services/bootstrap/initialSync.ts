import { syncEntity } from './syncEntity';

export async function initialSync(token: string) {
    console.log('🚀 Bootstrap offline...');

    await syncEntity("system_types", token);
    await syncEntity("currencies", token);
    await syncEntity("benefited", token);
    await syncEntity("countries", token);
    await syncEntity("categories", token);
    await syncEntity("subcategories", token);
    await syncEntity("institutions", token);
    await syncEntity("personal_accounts", token);
    await syncEntity("planned_transactions", token);
    await syncEntity("scheduled_transactions", token);
    await syncEntity("transactions", token);
    await syncEntity("budgets", token);
    await syncEntity("shared_budgets", token);
    await syncEntity("shared_budget_members", token);
    await syncEntity("bank_connections", token);
    await syncEntity("imported_movements", token);

    console.log('✅ Bootstrap completo');
}