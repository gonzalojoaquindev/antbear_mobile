import * as Crypto from 'expo-crypto';

const MAX_INFINITE_OCCURRENCES = 750;

export function generateScheduledTransactions(planned: any) {
    console.log("Generando transacciones programadas para:", planned);
    const scheduled = [];

    const firstPayment =
        planned.first_payment ??
        planned.firts_payment ??
        planned.start_date;

    const plannedId = planned.id ?? planned.id;

    if (!plannedId) {
        throw new Error('Missing planned transaction id for scheduled generation');
    }

    if (!firstPayment) {
        throw new Error('Missing first payment date for scheduled generation');
    }

    // No recurrente (Futura)
    if (!planned.is_recurrent) {
        scheduled.push({
            id: Crypto.randomUUID(),
            planned_id: plannedId,
            repetition: 1,
            scheduled_date: firstPayment,
            title: planned.title,
            notes: planned.notes || null,
            status: 'pending',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            deleted_at: null,
            is_synced: 0
        });

        return scheduled;
    }

    // Si es periódico sin término, se topa en MAX_INFINITE_OCCURRENCES.
    // Si tiene término (ends definido), se respeta ese número de repeticiones.
    // Fallback a 1 si por algún motivo llega is_recurrent=true sin ends ni
    // periodicidad infinita definida, para no generar un loop vacío en silencio.
    const repetitions =
        planned.ends != null
            ? planned.ends
            : MAX_INFINITE_OCCURRENCES;

    let currentDate = new Date(firstPayment);

    for (let i = 1; i <= repetitions; i++) {
        console.log(`Generando transacción programada #${i} para la fecha:`, currentDate.toISOString());

        scheduled.push({
            id: Crypto.randomUUID(),
            planned_id: plannedId,
            repetition: i,

            // Copia explícita antes de mutar currentDate, así el orden de las
            // líneas dentro del loop deja de importar para la fecha guardada
            scheduled_date: new Date(currentDate).toISOString(),
            title: planned.title,
            notes: planned.notes || null,
            status: 'pending',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            deleted_at: null,
            is_synced: 0
        });

        switch (planned.interval?.toLowerCase()) {

            case "día":
            case "dias":
            case "día(s)":
            case "dia":
                currentDate.setDate(
                    currentDate.getDate() + planned.every
                );
                break;

            case "mes":
            case "meses":
                currentDate.setMonth(
                    currentDate.getMonth() + planned.every
                );
                break;

            case "año":
            case "años":
                currentDate.setFullYear(
                    currentDate.getFullYear() + planned.every
                );
                break;

            default:
                throw new Error("Intervalo inválido");
        }
    }

    return scheduled;
}