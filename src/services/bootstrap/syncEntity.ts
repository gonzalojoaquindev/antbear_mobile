import { API_URL } from '@/src/config/apiConfig';
import { db } from '@/src/database/db';
import { SYNC_ENTITIES, SYSTEM_COLUMNS } from './syncConfig';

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
        const lastSync = '2025-01-01T00:00:00.000Z';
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

        for (const item of data) {

            const placeholders = allColumns.map(() => '?').join(',');

            const query = `
                INSERT OR REPLACE INTO ${config.table}
                (${allColumns.join(',')})
                VALUES (${placeholders})
            `;

            const values = allColumns.map(col => {

                if (col === 'sync_status') return 'synced';
                if (col === 'sync_action') return null;
                if (col === 'created_at') return item[col] ?? new Date().toISOString();
                if (col === 'updated_at') return item[col] ?? new Date().toISOString();
                if (col === 'deleted_at') return item[col] ?? null;

                return item[col];
            });

            await db.runAsync(query, values);
        }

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