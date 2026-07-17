import { API_URL } from '@/src/config/apiConfig';
import { db } from '@/src/database/db';

export async function syncCountries() {
    console.log('Sincronizando countries...');

    const response = await fetch(`${API_URL}/countries`);

    if (!response.ok) {
        throw new Error(`Error sincronizando countries (${response.status})`);
    }

    const result = await response.json();
    const countries = result.data || result;

    if (!Array.isArray(countries)) {
        throw new Error('La respuesta de countries no es una lista');
    }

    await db.withTransactionAsync(async () => {
        for (const country of countries) {
            const countryId = String(country.id ?? country.id ?? '');

            if (!countryId) {
                continue;
            }

            await db.runAsync(
                `
        INSERT OR REPLACE INTO countries (
          id,
          code,
          name,
          flag,
          currency_code,
          sync_status,
          sync_action,
          created_at,
          updated_at,
          deleted_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
                [
                    countryId,
                    country.code,
                    country.name,
                    country.flag,
                    country.currency_code,
                    'synced',
                    null,
                    country.created_at ?? new Date().toISOString(),
                    country.updated_at ?? new Date().toISOString(),
                    country.deleted_at ?? null,
                ]
            );
        }
    });

    console.log(`Countries sincronizados (${countries.length})`);
}
