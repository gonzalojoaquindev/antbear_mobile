export function formatCurrency(amount: number | null | undefined, currency = 'CLP') {
  if (amount == null) return '$0';
  return new Intl.NumberFormat('es-CL', { style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);
}

// Formats a raw amount input value ("12000") into a display string with
// thousand separators ("12.000"), for use while the user is typing.
export function formatAmountInput(raw: string | null | undefined): string {
  if (!raw) return '';
  const num = parseFloat(raw.replace(',', '.'));
  if (isNaN(num)) return '';
  return Math.trunc(num).toLocaleString('es-CL');
}

// Strips formatting from a masked amount input, returning a plain digit
// string ("12.000" -> "12000") suitable for parseFloat and storage.
export function parseAmountInput(text: string): string {
  const digits = text.replace(/[^0-9]/g, '');
  if (digits === '') return '';
  return String(parseInt(digits, 10));
}

export function formatDate(date: string | Date | null) {
  if (!date) return '';
  const d = new Date(date);
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatShortDate(date: string | Date | null) {
  if (!date) return '';
  const d = new Date(date);
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
}

export function formatDateTime(date: string | Date | null) {
  if (!date) return '';
  const d = new Date(date);
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function getTransactionLabel(type: string) {
  const labels: Record<string, string> = {
    IDD: 'Ingreso', GCD: 'Gasto', TEC: 'Transferencia',
    ADC: 'Adelanto', GCC: 'Crédito', PCD: 'Pago crédito',
  };
  return labels[type] || type;
}

export function getTransactionColor(type: string) {
  const map: Record<string, string> = {
    IDD: '#10B981', GCD: '#EF4444', TEC: '#3B82F6',
    ADC: '#F59E0B', GCC: '#F97316', PCD: '#06B6D4',
  };
  return map[type] || '#8888AA';
}

export function getAccountTypeLabel(type: string) {
  const labels: Record<string, string> = {
    cash: 'Efectivo', bank: 'Banco', credit: 'Tarjeta de crédito',
    '1': 'Débito', '2': 'Crédito', '3': 'Ahorro', '4': 'Efectivo', '5': 'Línea de crédito',
  };
  return labels[type] || type;
}

export function getRepeatLabel(type: string) {
  const labels: Record<string, string> = {
    none: 'Sin repetición', daily: 'Diario', weekly: 'Semanal',
    monthly: 'Mensual', annual: 'Anual', custom: 'Personalizado',
  };
  return labels[type] || type;
}
