import * as Crypto from 'expo-crypto';

const MAX_INFINITE_OCCURRENCES = 750;

// Tope de años a proyectar para periodicidades anuales sin término: 750
// repeticiones anuales serían 750 años, un horizonte sin sentido. Se limita
// a la esperanza de vida promedio de una persona en su lugar.
const MAX_LIFETIME_YEARS = 70;

function isAnnualInterval(interval: unknown): boolean {
    const value = String(interval ?? '').toLowerCase();
    return value === 'año' || value === 'años';
}

// Repeticiones a generar para una planificación periódica sin término
// (`ends` null). Para intervalos anuales se acota a MAX_LIFETIME_YEARS años
// de horizonte total (dividido por `every`, ej. cada 2 años -> 35
// repeticiones), en vez de usar el tope genérico de MAX_INFINITE_OCCURRENCES.
function getInfiniteRepetitions(planned: any): number {
    if (!isAnnualInterval(planned.interval)) return MAX_INFINITE_OCCURRENCES;
    const every = Number(planned.every) || 1;
    return Math.max(1, Math.round(MAX_LIFETIME_YEARS / every));
}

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
            : getInfiniteRepetitions(planned);

    // Cuotas ya pagadas antes de registrar la planificación en Antbear: no
    // generan scheduled_transactions (nunca podrán marcarse pagadas ni
    // generar una transacción real), pero sí corren el calendario — la
    // primera cuota generada debe caer en la fecha real que le corresponde,
    // no en `first_payment`. Se acota por seguridad aunque la validación
    // real vive en los formularios.
    const alreadyPaid = Math.max(0, Math.min(Number(planned.already_paid_installments) || 0, repetitions));

    let currentDate = new Date(firstPayment);

    for (let i = 1; i <= repetitions; i++) {
        if (i <= alreadyPaid) {
            // Se salta la fila, pero igual se avanza la fecha (al final del
            // loop) para que la cuota alreadyPaid+1 quede en su fecha real.
        } else {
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
        }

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