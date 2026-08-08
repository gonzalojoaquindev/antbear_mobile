import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { formatCurrency } from '@/src/utils/format';

// App 100% offline-first (SQLite local): no hay servidor que dispare push,
// así que el recordatorio se agenda como notificación LOCAL en el propio
// dispositivo para la fecha de cada scheduled_transaction.
//
// Como no existe una tarea en segundo plano confiable multiplataforma, la
// agenda se resincroniza cada vez que se recargan las transacciones
// programadas (crear/editar/marcar pagada/eliminar, o simplemente abrir la
// app). Por eso solo se programan las que caen dentro de una ventana
// cercana (WINDOW_DAYS): las más lejanas se agendarán en una sincronización
// futura, cuando ya estén dentro de la ventana.
const WINDOW_DAYS = 45;
const NOTIFICATION_HOUR = 9;
const ID_PREFIX = 'scheduled-tx-';
const CHANNEL_ID = 'scheduled-transactions';

const INCOME_CODES = ['IDD'];
const EXPENSE_CODES = ['GCD', 'GCC', 'PCD'];
const TRANSFER_CODES = ['TEC'];

Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

export async function requestNotificationPermissions(): Promise<boolean> {
    try {
        if (Platform.OS === 'android') {
            await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
                name: 'Transacciones programadas',
                importance: Notifications.AndroidImportance.DEFAULT,
            });
        }

        const current = await Notifications.getPermissionsAsync();
        if (current.status === 'granted') return true;

        const requested = await Notifications.requestPermissionsAsync();
        return requested.status === 'granted';

    } catch (err) {
        console.warn('⚠️ Error solicitando permisos de notificaciones', err);
        return false;
    }
}

function notificationIdFor(scheduledId: string): string {
    return `${ID_PREFIX}${scheduledId}`;
}

function resolveTitle(item: any): string {
    const code = item.type_transaction_code;
    if (INCOME_CODES.includes(code)) return '💰 Ingreso programado';
    if (TRANSFER_CODES.includes(code)) return '🔄 Transferencia programada';
    if (EXPENSE_CODES.includes(code)) return '💸 Pago programado';
    return '📅 Transacción programada';
}

function resolveBody(item: any): string {
    const desc = item.title || item.category_name || item.subcategory_name || 'Movimiento';
    const amount = Number(item.amount ?? 0);
    return `${desc} · ${formatCurrency(amount)}`;
}

// Hora local del recordatorio: mismo día que scheduled_date, a las
// NOTIFICATION_HOUR. Se ignora la hora original del dato (casi siempre
// medianoche, sin significado real para el usuario).
function resolveTriggerDate(scheduledDate: string): Date | null {
    const d = new Date(scheduledDate);
    if (isNaN(d.getTime())) return null;
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), NOTIFICATION_HOUR, 0, 0);
}

// Sincroniza las notificaciones locales con el estado actual de las
// transacciones programadas: agenda un recordatorio para cada pendiente
// dentro de los próximos WINDOW_DAYS días, y cancela cualquier notificación
// que ya no corresponda (pagada, cancelada, eliminada o fuera de ventana).
// Usa un identificador determinístico por fila, así reprogramar la misma
// no crea duplicados.
export async function syncScheduledTransactionNotifications(items: any[]): Promise<void> {
    try {
        const permissions = await Notifications.getPermissionsAsync();
        if (permissions.status !== 'granted') return;

        const now = new Date();
        const windowEnd = new Date(now);
        windowEnd.setDate(windowEnd.getDate() + WINDOW_DAYS);

        const shouldNotify = new Set<string>();

        for (const item of items) {
            if (item.status !== 'pending') continue;
            if (!item.scheduled_date) continue;

            const date = new Date(item.scheduled_date);
            if (isNaN(date.getTime())) continue;
            if (date < now || date > windowEnd) continue;

            const trigger = resolveTriggerDate(item.scheduled_date);
            if (!trigger) continue;

            const identifier = notificationIdFor(item.id);
            shouldNotify.add(identifier);

            await Notifications.scheduleNotificationAsync({
                identifier,
                content: {
                    title: resolveTitle(item),
                    body: resolveBody(item),
                    data: {
                        scheduledId: item.id,
                        plannedId: item.planned_id ?? null,
                    },
                },
                trigger: {
                    type: Notifications.SchedulableTriggerInputTypes.DATE,
                    date: trigger,
                    ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
                },
            });
        }

        const existing = await Notifications.getAllScheduledNotificationsAsync();
        const toCancel = existing.filter(
            (n) => n.identifier.startsWith(ID_PREFIX) && !shouldNotify.has(n.identifier)
        );

        await Promise.all(
            toCancel.map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier))
        );

    } catch (err) {
        console.warn('⚠️ Error sincronizando notificaciones de transacciones programadas', err);
    }
}
