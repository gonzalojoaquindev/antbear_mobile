import * as Crypto from 'expo-crypto';
import { db } from '@/src/database/db';

export class PlannedTransactionsRepository {

    static async create(data: {
        category_id?: string;
        subcategory_id?: string;
        user_id?: string;
        benefited_id?: string;
        origin_account_id?: string;
        destination_account_id?: string;
        type_transaction_id?: string;
        type_planned_transaction_id?: string;
        currency_id?: string;

        notes?: string;
        title?: string;

        first_payment?: string;
        deadline?: string;
        execution_date?: string;

        is_recurrent?: number;
        every?: number;
        interval?: string;
        ends?: number;

        total_amount?: number;
        amount?: number;
        pac?: number;
        already_paid_installments?: number;
    }) {

        const id = Crypto.randomUUID();
        const now = new Date().toISOString();

        await db.runAsync(
            `
        INSERT INTO planned_transactions (
            id,
            user_id,
            category_id,
            subcategory_id,

            benefited_id,
            origin_account_id,
            destination_account_id,

            type_transaction_id,
            type_planned_transaction_id,
            currency_id,

            notes,
            title,
            first_payment,

            deadline,
            is_recurrent,
            every,

            amount,
            interval,
            ends,

            total_amount,
            pac,
            execution_date,

            already_paid_installments,

            sync_status,
            sync_action,
            created_at,

            updated_at
        )
        VALUES (
            ?,
            ?, ?, ?,
            ?, ?, ?,
            ?, ?, ?,
            ?, ?, ?,
            ?, ?, ?,
            ?, ?, ?,
            ?, ?, ?,
            ?,
            ?, ?, ?,
            ?
        )
        `,
            [
                id,

                data.user_id ?? null,
                data.category_id ?? null,
                data.subcategory_id ?? null,

                data.benefited_id ?? null,
                data.origin_account_id ?? null,
                data.destination_account_id ?? null,

                data.type_transaction_id ?? null,
                data.type_planned_transaction_id ?? null,
                data.currency_id ?? 'CLP',

                data.notes ?? null,
                data.title ?? null,

                data.first_payment ?? null,
                data.deadline ?? null,

                data.is_recurrent ?? 0,
                data.every ?? null,

                data.amount ?? 0,
                data.interval ?? null,
                data.ends ?? null,

                data.total_amount ?? 0,
                data.pac ? 1 : 0,
                data.execution_date ?? null,

                data.already_paid_installments ?? 0,

                'pending',
                'create',

                now,
                now
            ]
        );

        return id;
    }

    static async getAll(userId?: string) {
        console.log("obteniendo transacciones planificadas de forma local...");

        const conditions = ['pt.deleted_at IS NULL'];
        const params: any[] = [];

        if (userId) {
            conditions.push('pt.user_id = ?');
            params.push(userId);
        }

        const rows = await db.getAllAsync(
            `
     SELECT
  pt.*,

  c.name   AS category_name,
  c.icon   AS category_icon,
  c.color  AS category_color,
  sc.name  AS subcategory_name,
  sc.icon  AS subcategory_icon,
  oa.name  AS origin_account_name,
  da.name  AS destination_account_name,
  b.name   AS benefited_name,
  stt.name AS type_transaction_name,
  stt.code AS type_transaction_code,
  stp.name AS type_planned_name,
  stp.code AS type_planned_code

FROM planned_transactions pt
LEFT JOIN categories       c   ON pt.category_id               = c.id
LEFT JOIN subcategories    sc  ON pt.subcategory_id            = sc.id
LEFT JOIN personal_accounts oa ON pt.origin_account_id        = oa.id
LEFT JOIN personal_accounts da ON pt.destination_account_id   = da.id
LEFT JOIN benefited         b  ON pt.benefited_id             = b.id
LEFT JOIN system_types     stt ON pt.type_transaction_id      = stt.id
LEFT JOIN system_types     stp ON pt.type_planned_transaction_id = stp.id

WHERE ${conditions.join(' AND ')}
ORDER BY pt.created_at DESC
      `,
            params
        );

        return rows;
    }

    /* ------------------------- */

    // Trae las planificaciones con progreso (cuotas pagadas/total, monto pagado/total)
    // excluyendo las periódicas sin término (is_recurrent=1 y ends=NULL), que generan
    // hasta 750 scheduled_transactions y no tienen un "total" real con el que medir avance.
    static async getActiveWithProgress(userId?: string) {

        const conditions = [
            'pt.deleted_at IS NULL',
            '(pt.is_recurrent = 0 OR pt.ends IS NOT NULL)',
        ];
        const params: any[] = [];

        if (userId) {
            conditions.push('pt.user_id = ?');
            params.push(userId);
        }

        const rows = await db.getAllAsync(
            `
      SELECT
        pt.*,

        c.name  AS category_name,
        c.icon  AS category_icon,
        c.color AS category_color,

        stp.name AS type_planned_name,
        stp.code AS type_planned_code,

        COUNT(st.id)                                                  AS total_installments,
        SUM(CASE WHEN st.status = 'paid' THEN 1 ELSE 0 END)            AS paid_installments,
        MIN(CASE WHEN st.status = 'pending' THEN st.scheduled_date END) AS next_due_date

      FROM planned_transactions pt
      LEFT JOIN categories c ON pt.category_id = c.id
      LEFT JOIN system_types stp ON pt.type_planned_transaction_id = stp.id
      LEFT JOIN scheduled_transactions st ON st.planned_id = pt.id AND st.deleted_at IS NULL

      WHERE ${conditions.join(' AND ')}
      GROUP BY pt.id
      ORDER BY (next_due_date IS NULL) ASC, next_due_date ASC, pt.created_at DESC
      `,
            params
        );

        return rows;
    }

    /* ------------------------- */

    static async getPendingSync() {

        const rows = await db.getAllAsync(
            `
    SELECT *
    FROM planned_transactions
    WHERE sync_status = 'pending'
    `
        );

        return rows;
    }

    /* ---------------------------- */

    static async update(
        id: string,
        data: {
            category_id?: string;
            user_id?: string;
            benefited_id?: string;
            origin_account_id?: string;
            destination_account_id?: string;
            type_transaction_id?: string;
            type_planned_transaction_id?: string;
            title?: string;
            notes?: string;
            first_payment?: string;
            deadline?: string;
            execution_date?: string;
            is_recurrent?: number;
            every?: number;
            interval?: string;
            ends?: number;
            total_amount?: number;
            amount?: number;
            pac?: number;
            currency_id?: string;
            already_paid_installments?: number;
        }
    ) {

        await db.runAsync(
            `
        UPDATE planned_transactions
        SET
            category_id = ?,
            user_id = ?,
            benefited_id = ?,
            origin_account_id = ?,
            destination_account_id = ?,
            type_transaction_id = ?,
            type_planned_transaction_id = ?,
            notes = ?,
            title = ?,
            first_payment = ?,
            deadline = ?,
            execution_date = ?,
            is_recurrent = ?,
            every = ?,
            interval = ?,
            ends = ?,
            total_amount = ?,
            amount = ?,
            pac = ?,
            currency_id = ?,
            already_paid_installments = ?,
            sync_status = ?,
            sync_action = ?,
            updated_at = ?
        WHERE id = ?
        `,
            [
                data.category_id ?? null,
                data.user_id ?? null,
                data.benefited_id ?? null,
                data.origin_account_id ?? null,
                data.destination_account_id ?? null,
                data.type_transaction_id ?? null,
                data.type_planned_transaction_id ?? null,

                data.title ?? null,
                data.notes ?? null,

                data.first_payment ?? null,
                data.deadline ?? null,
                data.execution_date ?? null,

                data.is_recurrent ? 1 : 0,
                data.every ?? null,
                data.interval ?? null,
                data.ends ?? null,

                data.total_amount ?? 0,
                data.amount ?? 0,
                data.pac ? 1 : 0,

                data.currency_id ?? "CLP",
                data.already_paid_installments ?? 0,

                "pending",
                "update",
                new Date().toISOString(),

                id
            ]
        );
    }

    static async softDelete(id: string) {

        await db.runAsync(
            `
    UPDATE planned_transactions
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
                'delete',
                id
            ]
        );

    }
    static async markAsSynced(id: string) {

        await db.runAsync(
            `
    UPDATE planned_transactions
    SET sync_status = 'synced',
    sync_action = NULL
    WHERE id = ?
    `,
            [id]
        );

    }


    static async fetchPlannedTypes() {
        console.log("obteniendo TYPOS transacciones planificadas de forma local...");
        const rows = await db.getAllAsync(
            `
                SELECT *
                FROM system_types
                WHERE group_name = 'planned_transaction_types'
                ORDER BY name ASC
                `
        );

        return rows;
    }

    static async fetchTransactionTypes() {
        console.log("obteniendo TYPOS transacciones de forma local...");
        const rows = await db.getAllAsync(
            `
                SELECT *
    FROM system_types
    WHERE group_name = 'transaction_types'
    AND code IN ('IDD', 'TEC', 'GCD');
                `
        );

        return rows;
    }

}