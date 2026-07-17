import { db } from "@/src/database/db";
import { generateScheduledTransactions } from "@/src/domain/plannedTransactions/generateScheduledTransactions";
import { PlannedTransactionsRepository } from "@/src/repositories/PlannedTransactionsRepository";
import { ScheduledTransactionsRepository } from "@/src/repositories/ScheduledTransactionsRepository";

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

        // 3. guardar scheduled
        for (const item of scheduled) {
            console.log('Guardando transacción programada en local con datos:', item);
            await ScheduledTransactionsRepository.create(item);
        }

        await db.execAsync('COMMIT');

        return plannedId;

    } catch (err) {
        await db.execAsync('ROLLBACK');
        throw err;
    }
}