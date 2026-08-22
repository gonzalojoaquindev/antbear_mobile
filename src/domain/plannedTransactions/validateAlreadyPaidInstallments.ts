// Cuotas ya pagadas antes de registrar la planificación en Antbear: no
// pueden ser negativas ni superar el total de cuotas (pueden igualarlo —
// una deuda ya completamente pagada es un estado válido, ver
// PlannedProgressCard/DebtsOverviewCard).
export function validateAlreadyPaidInstallments(value: number, totalInstallments: number): string | null {
    if (!Number.isFinite(value) || value < 0) {
        return 'Debe ser 0 o un número positivo';
    }
    if (!Number.isInteger(value)) {
        return 'Debe ser un número entero';
    }
    if (totalInstallments > 0 && value > totalInstallments) {
        return `No puede ser mayor al total de cuotas (${totalInstallments})`;
    }
    return null;
}
