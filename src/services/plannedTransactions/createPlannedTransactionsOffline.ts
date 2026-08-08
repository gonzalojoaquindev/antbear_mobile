import { db } from "@/src/database/db";
import { generateScheduledTransactions } from "@/src/domain/plannedTransactions/generateScheduledTransactions";
import { PlannedTransactionsRepository } from "@/src/repositories/PlannedTransactionsRepository";
import { ScheduledTransactionsRepository } from "@/src/repositories/ScheduledTransactionsRepository";
import { PersonalAccountsRepository } from "@/src/repositories/PersonalAccountsRepository";

// Código de transaction_types para "Gasto con crédito": consume crédito
// disponible de inmediato al crear la planificación, no al pagar las cuotas.
const CREDIT_EXPENSE_CODE = 'GCC';

export async function createPlannedTransactionOffline(planned: any) {
    await db.execAsync('BEGIN');
    try {
        // 1. guardar planned y obtener su id
        console.log('Guardando transacción planificada en local con datos:', planned);
        const plannedId = await PlannedTransactionsRepository.create(planned);

        // 2. generar scheduled usando el id real y la fecha correcta
        console.log('Generando transacciones programadas para la transacción planificada con ID:', plannedId);
        const scheduled = generateScheduledTransactions({
            ...planned,
            id: plannedId,
            first_payment: planned.first_payment
        });

        // 3. guardar scheduled en pocas sentencias en vez de una por cuota
        console.log(`Guardando ${scheduled.length} transacciones programadas en local`);
        await ScheduledTransactionsRepository.createMany(scheduled);

        // 4. si es un gasto con crédito, descontar crédito disponible de la
        // tarjeta/línea de origen por el total planificado (no por cuota)
        const typeRow = await db.getFirstAsync<{ code: string }>(
            'SELECT code FROM system_types WHERE id = ?',
            [planned.type_transaction_id]
        );

        if (typeRow?.code === CREDIT_EXPENSE_CODE && planned.origin_account_id) {
            const totalAmount = Number(planned.total_amount) || (Number(planned.amount) || 0) * (Number(planned.ends) || 1);
            await PersonalAccountsRepository.adjustCredit(planned.origin_account_id, totalAmount);
        }

        await db.execAsync('COMMIT');

        return plannedId;

    } catch (err) {
        await db.execAsync('ROLLBACK');
        throw err;
    }
}