import { db } from '@/src/database/db';

// Estas filas nunca se crean localmente por lotes (no hay createMany/push):
// nacen del pull genérico (ver syncEntity + SYNC_ENTITIES.bank_connections)
// o de la respuesta directa de POST /bank-connections al conectar un banco
// (upsertOne, para reflejarlo antes del próximo pull).
export class BankConnectionsRepository {

    static async getAll(userId?: string) {
        const conditions = ['deleted_at IS NULL'];
        const params: any[] = [];

        if (userId) {
            conditions.push('user_id = ?');
            params.push(userId);
        }

        const rows = await db.getAllAsync(
            `
      SELECT *
      FROM bank_connections
      WHERE ${conditions.join(' AND ')}
      ORDER BY created_at DESC
      `,
            params
        );

        return rows;
    }

    static async getById(id: string) {
        const rows = await db.getAllAsync(
            `SELECT * FROM bank_connections WHERE id = ?`,
            [id]
        );

        return (rows[0] as any) ?? null;
    }

    static async upsertOne(row: {
        id: string;
        user_id?: string | null;
        personal_account_id?: string | null;
        institution_code?: string | null;
        fintoc_account_id?: string | null;
        account_name?: string | null;
        account_number?: string | null;
        account_type?: string | null;
        status?: string | null;
        last_synced_at?: string | null;
        created_at?: string | null;
        updated_at?: string | null;
    }) {
        const now = new Date().toISOString();

        await db.runAsync(
            `
      INSERT OR REPLACE INTO bank_connections (
        id, user_id, personal_account_id, institution_code, fintoc_account_id,
        account_name, account_number, account_type, status, last_synced_at,
        sync_status, sync_action, created_at, updated_at, deleted_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', NULL, ?, ?, NULL)
      `,
            [
                row.id,
                row.user_id ?? null,
                row.personal_account_id ?? null,
                row.institution_code ?? null,
                row.fintoc_account_id ?? null,
                row.account_name ?? null,
                row.account_number ?? null,
                row.account_type ?? null,
                row.status ?? 'active',
                row.last_synced_at ?? null,
                row.created_at ?? now,
                row.updated_at ?? now,
            ]
        );
    }

    static async markRevokedLocally(id: string) {
        await db.runAsync(
            `
      UPDATE bank_connections
      SET status = 'revoked', deleted_at = ?, updated_at = ?
      WHERE id = ?
      `,
            [new Date().toISOString(), new Date().toISOString(), id]
        );
    }
}
