

import * as Crypto from 'expo-crypto';
import { db } from '@/src/database/db';

export class ScheduledTransactionsRepository {

    static async create(data: {
        planned_id: string;
        repetition?: number;
        scheduled_date?: string;
        title?: string;
        notes?: string;
        executed?: boolean;
        execution_date?: string;
        status?: string;

    }) {

        const id = Crypto.randomUUID();
        const now = new Date().toISOString();

        await db.runAsync(
            `
        INSERT INTO scheduled_transactions (
          id,
          planned_id,
          repetition,
          scheduled_date,
          title,
          notes,
          executed,
          execution_date,
          status,
          sync_status,
          sync_action,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
            [
                id,
                data.planned_id,
                data.repetition || null,
                data.scheduled_date || null,
                data.title || null,
                data.notes || null,
                data.executed ? 1 : 0,
                data.execution_date || null,
                data.status || 'pending',
                'pending',
                'create',
                now,
                now
            ]
        );

        return id;
    }

    // Inserta muchas filas en pocas sentencias SQL en vez de una por fila.
    // Evita congelar la UI cuando una planificación sin término genera
    // cientos de scheduled_transactions (ej: MAX_INFINITE_OCCURRENCES = 750).
    static async createMany(items: {
        id?: string;
        planned_id: string;
        repetition?: number;
        scheduled_date?: string;
        title?: string;
        notes?: string;
        executed?: boolean;
        execution_date?: string;
        status?: string;
    }[]) {

        if (items.length === 0) return [];

        const CHUNK_SIZE = 50; // 13 params/fila * 50 = 650, bajo el límite de variables de SQLite
        const now = new Date().toISOString();
        const ids: string[] = [];

        for (let i = 0; i < items.length; i += CHUNK_SIZE) {
            const chunk = items.slice(i, i + CHUNK_SIZE);
            const params: any[] = [];

            const placeholders = chunk.map((data) => {
                const id = data.id ?? Crypto.randomUUID();
                ids.push(id);

                params.push(
                    id,
                    data.planned_id,
                    data.repetition || null,
                    data.scheduled_date || null,
                    data.title || null,
                    data.notes || null,
                    data.executed ? 1 : 0,
                    data.execution_date || null,
                    data.status || 'pending',
                    'pending',
                    'create',
                    now,
                    now
                );

                return '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)';
            });

            await db.runAsync(
                `
        INSERT INTO scheduled_transactions (
          id,
          planned_id,
          repetition,
          scheduled_date,
          title,
          notes,
          executed,
          execution_date,
          status,
          sync_status,
          sync_action,
          created_at,
          updated_at
        )
        VALUES ${placeholders.join(', ')}
        `,
                params
            );
        }

        return ids;
    }

    static async getAll(userId?: string) {
        const conditions = ['st.deleted_at IS NULL'];
        const params: any[] = [];

        if (userId) {
            conditions.push('pt.user_id = ?');
            params.push(userId);
        }

        const rows = await db.getAllAsync(
            `
        SELECT
  st.*,
  pt.category_id,
  pt.subcategory_id,
  pt.benefited_id,
  pt.origin_account_id,
  pt.destination_account_id,
  pt.type_transaction_id,
  pt.type_planned_transaction_id,
  pt.currency_id,
  pt.amount,
  pt.title,
  pt.notes,
  pt.first_payment,
  pt.deadline,
  pt.is_recurrent,
  pt.every,
  pt.interval,
  pt.ends,
  pt.total_amount,
  pt.pac,
  pt.already_paid_installments,


  c.name  AS category_name,
  c.icon AS category_icon,
  sc.name AS subcategory_name,
  sc.icon AS subcategory_icon,
  oa.name AS origin_account_name,
  da.name AS destination_account_name,
  b.name  AS benefited_name

FROM scheduled_transactions st
LEFT JOIN planned_transactions pt  ON st.planned_id       = pt.id
LEFT JOIN categories           c   ON pt.category_id      = c.id
LEFT JOIN subcategories        sc  ON pt.subcategory_id   = sc.id
LEFT JOIN personal_accounts             oa  ON pt.origin_account_id      = oa.id
LEFT JOIN personal_accounts             da  ON pt.destination_account_id = da.id
LEFT JOIN benefited            b   ON pt.benefited_id     = b.id

WHERE ${conditions.join(' AND ')}
ORDER BY st.created_at DESC
        `,
            params
        );

        return rows;
    }

    static async getById(id: string) {
        const rows = await db.getAllAsync(
            `
        SELECT
  st.*,
  pt.category_id,
  pt.subcategory_id,
  pt.benefited_id,
  pt.origin_account_id,
  pt.destination_account_id,
  pt.type_transaction_id,
  pt.type_planned_transaction_id,
  pt.currency_id,
  pt.amount,
  pt.title,
  pt.notes,

  c.name  AS category_name,
  c.icon AS category_icon,
  sc.name AS subcategory_name,
  sc.icon AS subcategory_icon,
  oa.name AS origin_account_name,
  da.name AS destination_account_name,
  b.name  AS benefited_name

FROM scheduled_transactions st
LEFT JOIN planned_transactions pt  ON st.planned_id       = pt.id
LEFT JOIN categories           c   ON pt.category_id      = c.id
LEFT JOIN subcategories        sc  ON pt.subcategory_id   = sc.id
LEFT JOIN personal_accounts             oa  ON pt.origin_account_id      = oa.id
LEFT JOIN personal_accounts             da  ON pt.destination_account_id = da.id
LEFT JOIN benefited            b   ON pt.benefited_id     = b.id

WHERE st.id = ?
        `,
            [id]
        );

        return (rows[0] as any) ?? null;
    }

    static async getByPlannedId(plannedId: string) {
        const rows = await db.getAllAsync(
            `
      SELECT *
      FROM scheduled_transactions
      WHERE planned_id = ?
        AND deleted_at IS NULL
      `,
            [plannedId]
        );

        return rows;
    }

    static async getPendingSync() {

        const rows = await db.getAllAsync(
            `
      SELECT *
      FROM scheduled_transactions
      WHERE sync_status = 'pending'
      `
        );

        return rows;
    }

    static async update(
        id: string,
        data: {
            planned_id: string,
            repetition?: number,
            scheduled_date?: string,
            title?: string,
            notes?: string,
            executed?: boolean,
            execution_date?: string,
            status?: string,
        }
    ) {

        await db.runAsync(
            `
      UPDATE scheduled_transactions
      SET
        planned_id = ?,
        
        repetition = ?,
        title = ?,
        notes = ?,
        executed = ?,
        execution_date = ?,
        status = ?,
        scheduled_date = ?,

        sync_status = ?,
        sync_action = ?,
        updated_at = ?
      WHERE id = ?
      `,
            [
                data.planned_id,

                data.repetition || null,
                data.title || null,
                data.notes || null,
                data.executed !== undefined ? (data.executed ? 1 : 0) : null,
                data.execution_date || null,
                data.status || null,
                data.scheduled_date || null,
                'pending',
                'update',
                new Date().toISOString(),
                id
            ]
        );

    }

    static async softDelete(id: string) {

        await db.runAsync(
            `
      UPDATE scheduled_transactions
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

    static async softDeleteByPlannedId(plannedId: string) {
        await db.runAsync(
            `
      UPDATE scheduled_transactions
      SET
        deleted_at = ?,
        updated_at = ?,
        sync_status = ?,
        sync_action = ?
      WHERE planned_id = ?
        AND deleted_at IS NULL
      `,
            [
                new Date().toISOString(),
                new Date().toISOString(),
                'pending',
                'delete',
                plannedId
            ]
        );
        console.log(`Transacciones programadas asociadas al planned_id ${plannedId} marcadas como eliminadas`);
    }

    static async markAsSynced(id: string) {

        await db.runAsync(
            `
      UPDATE scheduled_transactions
      SET sync_status = 'synced',
      sync_action = NULL
      WHERE id = ?
      `,
            [id]
        );

    }

    static async markAsPaid(id: string, execution_date: string) {
        await db.runAsync(
            `
      UPDATE scheduled_transactions
      SET status = 'paid',
      execution_date = ?,
      sync_status = 'pending',
      sync_action = 'update',
      updated_at = ?
      WHERE id = ?
      `,
            [execution_date, new Date().toISOString(), id]
        );


    }

    // "Pago total de cuotas restantes": una sola transacción real cubre N
    // cuotas. Todas (incluida la "primaria", que además queda linkeada vía
    // transactions.scheduled_id como cualquier pago individual) guardan acá
    // el mismo settledTransactionId, para poder ubicarlas/revertirlas juntas.
    static async markManyAsPaidWithSettlement(ids: string[], executionDate: string, settledTransactionId: string) {
        if (ids.length === 0) return;

        const placeholders = ids.map(() => '?').join(',');
        await db.runAsync(
            `
      UPDATE scheduled_transactions
      SET status = 'paid',
      execution_date = ?,
      settled_transaction_id = ?,
      sync_status = 'pending',
      sync_action = 'update',
      updated_at = ?
      WHERE id IN (${placeholders})
      `,
            [executionDate, settledTransactionId, new Date().toISOString(), ...ids]
        );
    }

    // Revierte una cuota individual (matchea solo por id, settled_transaction_id
    // siempre NULL en ese caso — comportamiento idéntico a unmarkAsPaid) o un
    // grupo completo de "pago total" (matchea también por settled_transaction_id
    // compartido), en una sola query.
    static async unmarkPaidGroup(scheduledId: string, transactionId: string) {
        await db.runAsync(
            `
      UPDATE scheduled_transactions
      SET status = 'pending',
      execution_date = NULL,
      settled_transaction_id = NULL,
      sync_status = 'pending',
      sync_action = 'update',
      updated_at = ?
      WHERE deleted_at IS NULL
        AND (id = ? OR settled_transaction_id = ?)
      `,
            [new Date().toISOString(), scheduledId, transactionId]
        );
    }

    static async unmarkAsPaid(id: string) {
        await db.runAsync(
            `
      UPDATE scheduled_transactions
      SET status = 'pending',
      execution_date = NULL,
      sync_status = 'pending',
      sync_action = 'update',
      updated_at = ?
      WHERE id = ?
      `,
            [new Date().toISOString(), id]
        );
    }

    static async updateStatus(id: string, status: string) {
        await db.runAsync(
            `
      UPDATE scheduled_transactions
      SET status = ?,
      sync_status = 'pending',
      sync_action = 'update',
      updated_at = ?
      WHERE id = ?
      `,
            [status, new Date().toISOString(), id]
        );
    }


}

