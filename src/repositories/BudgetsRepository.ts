import * as Crypto from 'expo-crypto';
import { db } from '@/src/database/db';

// Códigos de transaction_types que representan gasto (mismo set que usan
// MonthlyExpensesCard/PlannedCashflowCard para totales de gasto planificado).
const EXPENSE_CODES = ['GCD', 'GCC', 'PCD'];

export class BudgetsRepository {

    static async create(data: {
        user_id?: string;
        category_id?: string;
        subcategory_id?: string;
        origin_account_id?: string;
        period_year: number;
        period_month: number;
        amount?: number;
        notes?: string;
    }) {

        const id = Crypto.randomUUID();
        const now = new Date().toISOString();

        await db.runAsync(
            `
        INSERT INTO budgets (
            id,
            user_id,
            category_id,
            subcategory_id,
            origin_account_id,
            period_year,
            period_month,
            amount,
            notes,
            sync_status,
            sync_action,
            created_at,
            updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
            [
                id,
                data.user_id ?? null,
                data.category_id ?? null,
                data.subcategory_id ?? null,
                data.origin_account_id ?? null,
                data.period_year,
                data.period_month,
                data.amount ?? 0,
                data.notes ?? null,
                'pending',
                'create',
                now,
                now,
            ]
        );

        return id;
    }

    static async getAllByPeriod(userId: string, periodYear: number, periodMonth: number) {

        const rows = await db.getAllAsync(
            `
      SELECT
        b.*,
        c.name  AS category_name,
        c.icon  AS category_icon,
        c.color AS category_color,
        sc.name AS subcategory_name,
        sc.icon AS subcategory_icon,
        a.name  AS origin_account_name
      FROM budgets b
      LEFT JOIN categories c ON b.category_id = c.id
      LEFT JOIN subcategories sc ON b.subcategory_id = sc.id
      LEFT JOIN personal_accounts a ON b.origin_account_id = a.id
      WHERE b.user_id = ?
        AND b.period_year = ?
        AND b.period_month = ?
        AND b.deleted_at IS NULL
      ORDER BY b.created_at ASC
      `,
            [userId, periodYear, periodMonth]
        );

        return rows;
    }

    // Gasto real de UN presupuesto: calza por subcategoría si el presupuesto
    // la define, si no por categoría (compatible con presupuestos antiguos
    // sin subcategoría); y por cuenta de origen solo si el presupuesto la
    // exige. Una consulta por presupuesto en vez de una agregada para todos
    // — son pocos presupuestos por período, y cada uno puede tener una
    // regla de matching distinta.
    static async getSpentForBudget(
        userId: string,
        budget: { category_id: string | null; subcategory_id: string | null; origin_account_id: string | null },
        startDate: string,
        endDate: string
    ): Promise<number> {

        const placeholders = EXPENSE_CODES.map(() => '?').join(', ');

        const row = await db.getFirstAsync<{ spent: number }>(
            `
      SELECT COALESCE(SUM(t.amount), 0) AS spent
      FROM transactions t
      LEFT JOIN system_types st ON t.type_id = st.id
      WHERE t.user_id = ?
        AND t.deleted_at IS NULL
        AND st.code IN (${placeholders})
        AND (
            (? IS NOT NULL AND t.subcategory_id = ?)
            OR (? IS NULL AND t.category_id = ?)
        )
        AND (? IS NULL OR t.origin_account_id = ?)
        AND date(t.execution_date) BETWEEN date(?) AND date(?)
      `,
            [
                userId,
                ...EXPENSE_CODES,
                budget.subcategory_id, budget.subcategory_id,
                budget.subcategory_id, budget.category_id,
                budget.origin_account_id, budget.origin_account_id,
                startDate, endDate,
            ]
        );

        return Number(row?.spent ?? 0);
    }

    static async getPendingSync() {

        const rows = await db.getAllAsync(
            `
    SELECT *
    FROM budgets
    WHERE sync_status = 'pending'
    `
        );

        return rows;
    }

    static async update(
        id: string,
        data: {
            category_id?: string;
            subcategory_id?: string;
            origin_account_id?: string;
            period_year: number;
            period_month: number;
            amount?: number;
            notes?: string;
        }
    ) {

        // Releer antes de actualizar: si la fila todavía no se sincronizó
        // (sync_action='create'), no debe pasar a 'update' — el servidor
        // nunca la vio. Mismo cuidado que SubcategoriesRepository.
        const existing = await db.getFirstAsync<{ sync_action: string | null }>(
            `SELECT sync_action FROM budgets WHERE id = ?`,
            [id]
        );
        const nextAction = existing?.sync_action === 'create' ? 'create' : 'update';

        await db.runAsync(
            `
        UPDATE budgets
        SET
            category_id = ?,
            subcategory_id = ?,
            origin_account_id = ?,
            period_year = ?,
            period_month = ?,
            amount = ?,
            notes = ?,
            sync_status = ?,
            sync_action = ?,
            updated_at = ?
        WHERE id = ?
        `,
            [
                data.category_id ?? null,
                data.subcategory_id ?? null,
                data.origin_account_id ?? null,
                data.period_year,
                data.period_month,
                data.amount ?? 0,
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
            `SELECT sync_action FROM budgets WHERE id = ?`,
            [id]
        );
        const nextAction = existing?.sync_action === 'create' ? 'create' : 'delete';

        await db.runAsync(
            `
    UPDATE budgets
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
    UPDATE budgets
    SET sync_status = 'synced',
    sync_action = NULL
    WHERE id = ?
    `,
            [id]
        );
    }
}
