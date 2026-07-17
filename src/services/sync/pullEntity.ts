// src/services/sync/pullEntity.ts

import { API_URL } from '@/src/config/apiConfig';
import { db } from '@/src/database/db';

type PullEntityParams = {
    token: string;
    endpoint: string;
    table: string;
    columns: string[];
};

export async function pullEntity({
    token,
    endpoint,
    table,
    columns,
}: PullEntityParams) {

    try {

        const lastSync = '2025-01-01T00:00:00.000Z';

        if (!token) {
            console.error(`❌ ${endpoint}: token vacío`);
            return;
        }

        const response = await fetch(
            `${API_URL}/${endpoint}/changes/${lastSync}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            }
        );

        if (!response.ok) {
            const errorText = await response.text();
            console.error(`❌ Error ${endpoint}:`, errorText);
            return;
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            console.error(`❌ ${endpoint} no devolvió array`, data);
            return;
        }

        console.log(`📥 ${endpoint}: ${data.length} registros`);

        for (const item of data) {

            const placeholders = columns.map(() => '?').join(', ');

            const query = `
                INSERT OR REPLACE INTO ${table}
                (${columns.join(', ')})
                VALUES (${placeholders})
            `;

            const values = columns.map(col => {
                if (col === 'sync_status') return 'synced';
                if (col === 'sync_action') return null;
                return item[col];
            });

            await db.runAsync(query, values);
        }

        console.log(`✅ Pull completo ${endpoint}`);

    } catch (err) {
        console.error(`❌ Error pull ${endpoint}`, err);
    }
}