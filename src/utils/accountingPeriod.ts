export interface AccountingPeriod {
    start: Date;
    end: Date;
    label: string;
}

function addMonths(date: Date, months: number): Date {
    const d = new Date(date);
    d.setMonth(d.getMonth() + months);
    return d;
}

function capitalize(text: string): string {
    return text.charAt(0).toUpperCase() + text.slice(1);
}

function formatShort(date: Date): string {
    return date.toLocaleDateString('es-CL', { day: '2-digit', month: 'short' });
}

// Calcula el período contable ("mes a medida") que contiene `referenceDate`,
// desplazado `monthOffset` períodos hacia adelante/atrás. `startDay` (1-28)
// es el día del mes en que arranca el período: por ejemplo, con startDay=25
// el período va del 25 de un mes al 24 del mes siguiente, para calzar con
// sueldos pagados antes de fin de mes.
export function getAccountingPeriod(
    referenceDate: Date,
    startDay: number,
    monthOffset = 0
): AccountingPeriod {

    const day = Math.min(Math.max(Math.round(startDay) || 1, 1), 28);

    let start = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), day);

    if (referenceDate.getDate() < day) {
        start = addMonths(start, -1);
    }

    start = addMonths(start, monthOffset);
    start.setHours(0, 0, 0, 0);

    const end = addMonths(start, 1);
    end.setDate(end.getDate() - 1);
    end.setHours(23, 59, 59, 999);

    const label = day === 1
        ? capitalize(start.toLocaleDateString('es-CL', { month: 'long', year: 'numeric' }))
        : `${formatShort(start)} – ${end.toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' })}`;

    return { start, end, label };
}

export function isDateInPeriod(
    value: string | Date | null | undefined,
    period: AccountingPeriod
): boolean {
    if (!value) return false;
    const d = new Date(value);
    if (isNaN(d.getTime())) return false;
    return d >= period.start && d <= period.end;
}
