// src/services/sync/syncEntity.ts

import { API_URL } from '@/src/config/apiConfig';
import AsyncStorage from '@react-native-async-storage/async-storage';

type SyncEntityParams = {
    endpoint: string;
    repository: {
        getPendingSync: () => Promise<any[]>;
        markAsSynced: (id: string) => Promise<void>;
    };
};

export async function syncEntity({
    endpoint,
    repository,
}: SyncEntityParams) {

    try {
        // Obtener token del almacenamiento
        const token = await AsyncStorage.getItem('authToken');
        if (!token) {
            console.warn(`⚠️ No hay token disponible para sincronizar ${endpoint}`);
            return;
        }

        const pending =
            await repository.getPendingSync();

        if (pending.length === 0) {
            console.log(`ℹ️ No hay cambios pendientes para ${endpoint}`);
            return;
        }

        console.log(`📤 Sincronizando ${pending.length} registros de ${endpoint}...`);

        const syncOne = async (item: any) => {
            const localId = item.id;
            const payload = {
                ...item,
                id: localId,
            };

            try {

                const response = await fetch(`${API_URL}/${endpoint}/sync`,
                    {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`,
                        },
                        body: JSON.stringify(payload),
                    }
                );

                if (!response.ok) {
                    const errorText = await response.text();
                    throw new Error(`HTTP ${response.status}: ${errorText}`);
                }

                await repository.markAsSynced(
                    localId
                );

                console.log(
                    `✅ ${endpoint} sincronizado:`,
                    localId
                );

            } catch (err) {

                console.error(
                    `❌ Error sincronizando ${endpoint}:`,
                    localId,
                    err
                );

            }
        };

        // Se envían en lotes concurrentes en vez de uno por uno: con cientos de
        // registros pendientes (ej: una planificación sin término), sincronizar
        // secuencialmente puede tardar minutos.
        const CONCURRENCY = 8;
        for (let i = 0; i < pending.length; i += CONCURRENCY) {
            const batch = pending.slice(i, i + CONCURRENCY);
            await Promise.all(batch.map(syncOne));
        }

    } catch (err) {
        console.error(`❌ Error en sincronización de ${endpoint}:`, err);
    }
}
