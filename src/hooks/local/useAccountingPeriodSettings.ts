import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'accounting_period_start_day';
const DEFAULT_START_DAY = 1;

// Día del mes (1-28) en que empieza el "mes contable" del usuario, para
// separar sus finanzas del mes calendario cuando cobra el sueldo antes de
// fin de mes. Se guarda en AsyncStorage: es una preferencia local del
// dispositivo, igual que el resto del estado de sesión de esta app.
export function useAccountingPeriodSettings() {

    const [startDay, setStartDayState] = useState(DEFAULT_START_DAY);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        (async () => {
            try {
                const saved = await AsyncStorage.getItem(STORAGE_KEY);
                if (saved != null) {
                    const parsed = Number(saved);
                    if (!isNaN(parsed)) setStartDayState(parsed);
                }
            } catch (err) {
                console.error('❌ Error cargando día de inicio del mes contable', err);
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    const setStartDay = useCallback(async (day: number) => {
        const clamped = Math.min(Math.max(Math.round(day), 1), 28);
        setStartDayState(clamped);
        try {
            await AsyncStorage.setItem(STORAGE_KEY, String(clamped));
        } catch (err) {
            console.error('❌ Error guardando día de inicio del mes contable', err);
        }
    }, []);

    return { startDay, setStartDay, loading };
}
