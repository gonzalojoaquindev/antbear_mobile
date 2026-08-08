import { generateScheduledTransactions } from './generateScheduledTransactions';
import { ScheduledTransactionsRepository } from '@/src/repositories/ScheduledTransactionsRepository';

// Al editar una planificación (fecha de primer pago, "Repetir", intervalo,
// cada cuánto o fecha/cantidad de término), sus transacciones programadas
// deben reflejar el nuevo calendario en vez de conservar las fechas con las
// que se crearon originalmente.
//
// Las cuotas "paid" o "cancelled" son historial/decisiones explícitas del
// usuario y nunca se tocan (se identifican por su número de `repetition`).
// El resto ("pending"/"overdue") se reemplaza por completo con la
// proyección recalculada desde los datos actualizados.
export async function resyncScheduledTransactions(
    plannedId: string,
    updatedPlanned: any,
    existingScheduled: any[]
) {
    const newSchedule = generateScheduledTransactions({ ...updatedPlanned, id: plannedId });

    const preservedRepetitions = new Set(
        existingScheduled
            .filter((s: any) => s.status === 'paid' || s.status === 'cancelled')
            .map((s: any) => s.repetition)
    );

    const toRemove = existingScheduled.filter(
        (s: any) => s.status !== 'paid' && s.status !== 'cancelled'
    );

    for (const row of toRemove) {
        await ScheduledTransactionsRepository.softDelete(row.id);
    }

    const toInsert = newSchedule.filter((s: any) => !preservedRepetitions.has(s.repetition));

    if (toInsert.length > 0) {
        await ScheduledTransactionsRepository.createMany(toInsert);
    }
}
