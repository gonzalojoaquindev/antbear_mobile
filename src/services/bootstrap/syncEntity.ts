import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '@/src/config/apiConfig';
import { db } from '@/src/database/db';
import { SYNC_ENTITIES, SYSTEM_COLUMNS } from './syncConfig';

const EPOCH = '2025-01-01T00:00:00.000Z';

// Margen de seguridad restado al guardar el nuevo lastSync: cubre el
// desfase de reloj entre dispositivo y servidor, y la ventana entre "se
// arma el request" y "el servidor efectivamente evalúa el WHERE". Genera
// solapamiento (se puede volver a bajar alguna fila ya sincronizada) pero
// eso es inofensivo porque el insert es INSERT OR REPLACE por id.
const SYNC_SAFETY_MARGIN_MS = 5000;

// Se namespacea por token: distinto usuario logueado en el mismo
// dispositivo = distinto token = fuerza un pull completo para esa cuenta
// en vez de arriesgarse a "saltarse" datos del usuario nuevo comparando
// contra el lastSync guardado por el usuario anterior.
function lastSyncKey(entityKey: string, token: string) {
    return `lastSync:${token}:${entityKey}`;
}

async function getLastSync(entityKey: string, token: string): Promise<string> {
    const stored = await AsyncStorage.getItem(lastSyncKey(entityKey, token));
    return stored ?? EPOCH;
}

async function setLastSync(entityKey: string, token: string, value: string) {
    await AsyncStorage.setItem(lastSyncKey(entityKey, token), value);
}

export async function syncEntity(
    entityKey: keyof typeof SYNC_ENTITIES,
    token: string
) {
    try {
        const config = SYNC_ENTITIES[entityKey];
        if (!config) {
            console.error(`❌ No existe config para ${entityKey}`);
            return;
        }

        if (!token) {
            console.error(`❌ ${entityKey}: token vacío`);
            return;
        }

        const allColumns = [...config.columns, ...SYSTEM_COLUMNS];
        const lastSync = await getLastSync(entityKey, token);
        const requestStartedAt = Date.now();
        const response = await fetch(
            `${API_URL}/${config.endpoint}/changes/${lastSync}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            }
        );

        if (!response.ok) {
            const error = await response.text();
            console.error(`❌ ${entityKey} error:`, error);
            return;
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            console.error(`❌ ${entityKey} no es array`, data);
            return;
        }

        console.log(`📥 ${entityKey}: ${data.length}`);

        if (data.length > 0) {

            const resolveValues = (item: any) =>
                allColumns.map(col => {
                    if (col === 'sync_status') return 'synced';
                    if (col === 'sync_action') return null;
                    if (col === 'created_at') return item[col] ?? new Date().toISOString();
                    if (col === 'updated_at') return item[col] ?? new Date().toISOString();
                    if (col === 'deleted_at') return item[col] ?? null;

                    return item[col];
                });

            // Inserta en pocas sentencias por transacción en vez de una por fila
            // (con miles de filas, ej. scheduled_transactions, hacer un
            // runAsync por fila fuera de una transacción es lo que hacía tan
            // lento el arranque). Mismo criterio que
            // ScheduledTransactionsRepository.createMany: chunk conservador
            // por debajo del límite de variables bind de SQLite.
            const CHUNK_SIZE = Math.max(1, Math.floor(500 / allColumns.length));
            const rowPlaceholder = `(${allColumns.map(() => '?').join(',')})`;

            await db.execAsync('BEGIN');
            try {
                for (let i = 0; i < data.length; i += CHUNK_SIZE) {
                    const chunk = data.slice(i, i + CHUNK_SIZE);

                    const query = `
                        INSERT OR REPLACE INTO ${config.table}
                        (${allColumns.join(',')})
                        VALUES ${chunk.map(() => rowPlaceholder).join(',')}
                    `;

                    const values = chunk.flatMap(resolveValues);

                    await db.runAsync(query, values);
                }
                await db.execAsync('COMMIT');
            } catch (err) {
                await db.execAsync('ROLLBACK');
                throw err;
            }
        }

        const nextLastSync = new Date(requestStartedAt - SYNC_SAFETY_MARGIN_MS).toISOString();
        await setLastSync(entityKey, token, nextLastSync);

        console.log(`✅ ${entityKey} sync OK`);

    } catch (err) {
        console.error(`❌ syncEntity ${entityKey}`, err);
    }
}

/* 
esta función se encarga de sincronizar una entidad específica entre la base de datos local y el servidor.
syncEntity('categories', token)
syncEntity('personal_accounts', token)
syncEntity('institutions', token)
...

*/