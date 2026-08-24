import { db } from '@/src/database/db';

// Bandeja de revisión: filas que crea el webhook de Fintoc en el backend y
// que solo el pull sincroniza en bloque. La única mutación del móvil es
// "resolver" un movimiento (ver useLocalImportedMovements.resolveMovement),
// que pega directo a POST /imported-movements/:id/resolve — no hay push
// genérico para esta tabla.
export class ImportedMovementsRepository {

    // 'unmatched' y 'matched_schedule' son los dos estados que todavía
    // esperan una decisión del usuario; 'confirmed'/'dismissed' ya se
    // resolvieron y no vuelven a aparecer en la bandeja.
    static async getPending(userId?: string) {
        const conditions = [
            "deleted_at IS NULL",
            "match_status IN ('unmatched', 'matched_schedule')",
        ];
        const params: any[] = [];

        if (userId) {
            conditions.push('user_id = ?');
            params.push(userId);
        }

        const rows = await db.getAllAsync(
            `
      SELECT *
      FROM imported_movements
      WHERE ${conditions.join(' AND ')}
      ORDER BY transaction_date DESC
      `,
            params
        );

        return rows;
    }

    static async getById(id: string) {
        const rows = await db.getAllAsync(
            `SELECT * FROM imported_movements WHERE id = ?`,
            [id]
        );

        return (rows[0] as any) ?? null;
    }

    static async upsertOne(row: {
        id: string;
        bank_connection_id: string;
        user_id?: string | null;
        fintoc_movement_id?: string | null;
        amount?: number | string | null;
        currency?: string | null;
        description?: string | null;
        movement_type?: string | null;
        transaction_date?: string | null;
        fintoc_status?: string | null;
        match_status?: string | null;
        matched_scheduled_id?: string | null;
        created_transaction_id?: string | null;
        created_at?: string | null;
        updated_at?: string | null;
    }) {
        const now = new Date().toISOString();

        await db.runAsync(
            `
      INSERT OR REPLACE INTO imported_movements (
        id, bank_connection_id, user_id, fintoc_movement_id, amount, currency,
        description, movement_type, transaction_date, fintoc_status,
        match_status, matched_scheduled_id, created_transaction_id,
        sync_status, sync_action, created_at, updated_at, deleted_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', NULL, ?, ?, NULL)
      `,
            [
                row.id,
                row.bank_connection_id,
                row.user_id ?? null,
                row.fintoc_movement_id ?? null,
                row.amount ?? null,
                row.currency ?? 'CLP',
                row.description ?? null,
                row.movement_type ?? null,
                row.transaction_date ?? null,
                row.fintoc_status ?? null,
                row.match_status ?? 'unmatched',
                row.matched_scheduled_id ?? null,
                row.created_transaction_id ?? null,
                row.created_at ?? now,
                row.updated_at ?? now,
            ]
        );
    }

    static async markResolvedLocally(id: string, status: 'confirmed' | 'dismissed', transactionId?: string | null) {
        await db.runAsync(
            `
      UPDATE imported_movements
      SET match_status = ?,
          created_transaction_id = ?,
          updated_at = ?
      WHERE id = ?
      `,
            [status, status === 'confirmed' ? (transactionId ?? null) : null, new Date().toISOString(), id]
        );
    }
}
