import { db } from '@/src/database/db';

export class SharedBudgetMembersRepository {

    static async getByBudget(sharedBudgetId: string) {

        const rows = await db.getAllAsync(
            `
      SELECT *
      FROM shared_budget_members
      WHERE shared_budget_id = ?
        AND deleted_at IS NULL
      ORDER BY created_at ASC
      `,
            [sharedBudgetId]
        );

        return rows;
    }

    // Invitaciones pendientes de responder (para el usuario invitado).
    static async getPendingInvites(userId: string) {

        const rows = await db.getAllAsync(
            `
      SELECT sbm.*, sb.name AS budget_name, sb.target_amount, sb.period_year, sb.period_month
      FROM shared_budget_members sbm
      JOIN shared_budgets sb ON sb.id = sbm.shared_budget_id
      WHERE sbm.user_id = ?
        AND sbm.status = 'invited'
        AND sbm.deleted_at IS NULL
        AND sb.deleted_at IS NULL
      ORDER BY sbm.created_at DESC
      `,
            [userId]
        );

        return rows;
    }

    static async getPendingSync() {

        const rows = await db.getAllAsync(
            `
    SELECT *
    FROM shared_budget_members
    WHERE sync_status = 'pending'
    `
        );

        return rows;
    }

    // Aceptar o rechazar una invitación: solo cambia tu propia fila.
    static async respondToInvite(id: string, status: 'active' | 'declined') {

        await db.runAsync(
            `
    UPDATE shared_budget_members
    SET
      status = ?,
      sync_status = 'pending',
      sync_action = 'update',
      updated_at = ?
    WHERE id = ?
    `,
            [status, new Date().toISOString(), id]
        );
    }

    static async markAsSynced(id: string) {

        await db.runAsync(
            `
    UPDATE shared_budget_members
    SET sync_status = 'synced',
    sync_action = NULL
    WHERE id = ?
    `,
            [id]
        );
    }
}
