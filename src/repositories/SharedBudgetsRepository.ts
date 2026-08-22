import * as Crypto from 'expo-crypto';
import { db } from '@/src/database/db';

export class SharedBudgetsRepository {

    static async create(data: {
        owner_id: string;
        owner_name?: string;
        owner_email?: string;
        name: string;
        category_id?: string;
        subcategory_id?: string;
        origin_account_id?: string;
        period_year: number;
        period_month: number;
        target_amount?: number;
        currency?: string;
        notes?: string;
    }) {

        const id = Crypto.randomUUID();
        const now = new Date().toISOString();

        await db.runAsync(
            `
        INSERT INTO shared_budgets (
            id, owner_id, name, category_id, subcategory_id, origin_account_id, period_year, period_month,
            target_amount, currency, notes, sync_status, sync_action, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
            [
                id,
                data.owner_id,
                data.name,
                data.category_id ?? null,
                data.subcategory_id ?? null,
                data.origin_account_id ?? null,
                data.period_year,
                data.period_month,
                data.target_amount ?? 0,
                data.currency ?? 'CLP',
                data.notes ?? null,
                'pending',
                'create',
                now,
                now,
            ]
        );

        // El backend crea esta misma fila del dueño al sincronizar el
        // presupuesto (ver POST /shared-budgets/sync), así que nace
        // 'synced' localmente: es solo para que la UI la muestre de
        // inmediato, no hay que empujarla aparte.
        await db.runAsync(
            `
        INSERT INTO shared_budget_members (
            id, shared_budget_id, user_id, user_name, user_email, status, invited_by, sync_status, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?, 'active', ?, 'synced', ?, ?)
        `,
            [Crypto.randomUUID(), id, data.owner_id, data.owner_name ?? null, data.owner_email ?? null, data.owner_id, now, now]
        );

        return id;
    }

    static async getAllByPeriod(periodYear: number, periodMonth: number) {

        const rows = await db.getAllAsync(
            `
      SELECT
        sb.*,
        c.name  AS category_name,
        c.icon  AS category_icon,
        c.color AS category_color,
        sc.name AS subcategory_name,
        sc.icon AS subcategory_icon,
        a.name  AS origin_account_name
      FROM shared_budgets sb
      LEFT JOIN categories c ON sb.category_id = c.id
      LEFT JOIN subcategories sc ON sb.subcategory_id = sc.id
      LEFT JOIN personal_accounts a ON sb.origin_account_id = a.id
      WHERE sb.period_year = ?
        AND sb.period_month = ?
        AND sb.deleted_at IS NULL
      ORDER BY sb.created_at ASC
      `,
            [periodYear, periodMonth]
        );

        return rows;
    }

    static async getPendingSync() {

        const rows = await db.getAllAsync(
            `
    SELECT *
    FROM shared_budgets
    WHERE sync_status = 'pending'
    `
        );

        return rows;
    }

    static async update(
        id: string,
        data: {
            name: string;
            category_id?: string;
            subcategory_id?: string;
            origin_account_id?: string;
            period_year: number;
            period_month: number;
            target_amount?: number;
            currency?: string;
            notes?: string;
        }
    ) {

        const existing = await db.getFirstAsync<{ sync_action: string | null }>(
            `SELECT sync_action FROM shared_budgets WHERE id = ?`,
            [id]
        );
        const nextAction = existing?.sync_action === 'create' ? 'create' : 'update';

        await db.runAsync(
            `
        UPDATE shared_budgets
        SET
            name = ?,
            category_id = ?,
            subcategory_id = ?,
            origin_account_id = ?,
            period_year = ?,
            period_month = ?,
            target_amount = ?,
            currency = ?,
            notes = ?,
            sync_status = ?,
            sync_action = ?,
            updated_at = ?
        WHERE id = ?
        `,
            [
                data.name,
                data.category_id ?? null,
                data.subcategory_id ?? null,
                data.origin_account_id ?? null,
                data.period_year,
                data.period_month,
                data.target_amount ?? 0,
                data.currency ?? 'CLP',
                data.notes ?? null,
                'pending',
                nextAction,
                new Date().toISOString(),
                id,
            ]
        );
    }

    static async softDelete(id: string) {

        const existing = await db.getFirstAsync<{ sync_action: string | null }>(
            `SELECT sync_action FROM shared_budgets WHERE id = ?`,
            [id]
        );
        const nextAction = existing?.sync_action === 'create' ? 'create' : 'delete';

        await db.runAsync(
            `
    UPDATE shared_budgets
    SET
      deleted_at = ?,
      updated_at = ?,
      sync_status = ?,
      sync_action = ?
    WHERE id = ?
    `,
            [
                new Date().toISOString(),
                new Date().toISOString(),
                'pending',
                nextAction,
                id,
            ]
        );
    }

    static async markAsSynced(id: string) {

        await db.runAsync(
            `
    UPDATE shared_budgets
    SET sync_status = 'synced',
    sync_action = NULL
    WHERE id = ?
    `,
            [id]
        );
    }
}
