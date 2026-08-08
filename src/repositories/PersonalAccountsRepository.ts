import * as Crypto from 'expo-crypto';
import { db } from '@/src/database/db';

export class PersonalAccountsRepository {


    static async create(data: {
        institution_id: string;
        user_id: string;
        type_id: string;
        name: string;
        color?: string;
        debit?: number;
        credit_limit?: number;
        credit_used?: number;
        available_credit?: number;
        payment_date?: number;
        start_billed_period?: number;
        end_billed_period?: number;
        available_total?: number;
        balance: number;

    }) {

        /* 
       CREATE TABLE IF NOT EXISTS personal_accounts (
    id TEXT PRIMARY KEY NOT NULL,

    institution_id TEXT,
    user_id TEXT,
    type_id TEXT,

    name TEXT NOT NULL,
    color TEXT,

    debit REAL,
    credit_limit REAL,
    credit_used REAL,
    available_credit REAL,

    payment_date INTEGER,
    start_billed_period INTEGER,
    end_billed_period INTEGER,

    available_total REAL,
    balance REAL NOT NULL,

    sync_status TEXT,
    sync_action TEXT,

    created_at TEXT,
    updated_at TEXT,
    deleted_at TEXT
        */

        const id = Crypto.randomUUID();

        await db.runAsync(
            `
      INSERT INTO personal_accounts (
        id,
        institution_id,
        user_id,
        type_id,
        name,
        color,
        debit,
        credit_limit,  
        credit_used,
        available_credit,
        payment_date,
        start_billed_period,
        end_billed_period,
        available_total,
        balance,
        sync_status,
        sync_action,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
            [
                id,
                data.institution_id,
                data.user_id,
                data.type_id,
                data.name,
                data.color || null,
                data.debit || null,
                data.credit_limit || null,
                data.credit_used || null,
                data.available_credit || null,
                data.payment_date || null,
                data.start_billed_period || null,
                data.end_billed_period || null,
                data.available_total || null,
                data.balance,
                'pending',
                'create',
                new Date().toISOString()
            ]
        );

        return id;
    }

    static async getAll(userId?: string) {
        console.log('👀 Consultando personal_accounts');

        const conditions = ['pa.deleted_at IS NULL'];
        const params: any[] = [];

        if (userId) {
            conditions.push('pa.user_id = ?');
            params.push(userId);
        }

        const rows = await db.getAllAsync(
            `
      SELECT
        pa.*, 
        st.name AS type_name,
        st.code AS type_code,
        i.name AS institution_name
      FROM personal_accounts pa
      LEFT JOIN system_types st
        ON st.id = pa.type_id
      LEFT JOIN institutions i
        ON i.id = pa.institution_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY pa.created_at DESC
      `,
            params
        );

        console.log(`✅ personal_accounts obtenidas: ${rows.length}`);

        return rows;
    }

    // Suma (o resta, con delta negativo) al saldo real de la cuenta en vez de
    // sobreescribir la fila completa, para reflejar el efecto de una transacción
    // real (gasto, ingreso o transferencia) sobre personal_accounts.debit.
    static async adjustDebit(accountId: string, delta: number) {

        if (!accountId || !delta) return;

        await db.runAsync(
            `
    UPDATE personal_accounts
    SET
      debit = COALESCE(debit, 0) + ?,
      updated_at = ?,
      sync_status = ?,
      sync_action = ?
    WHERE id = ?
    `,
            [
                delta,
                new Date().toISOString(),
                'pending',
                'update',
                accountId
            ]
        );

    }

    // Consume (o libera, con delta negativo) crédito de la línea/tarjeta:
    // aumenta credit_used y reduce available_credit en la misma cantidad,
    // manteniéndolos en sincronía sin sobreescribir el resto de la fila.
    static async adjustCredit(accountId: string, delta: number) {

        if (!accountId || !delta) return;

        await db.runAsync(
            `
    UPDATE personal_accounts
    SET
      credit_used = COALESCE(credit_used, 0) + ?,
      available_credit = COALESCE(available_credit, 0) - ?,
      updated_at = ?,
      sync_status = ?,
      sync_action = ?
    WHERE id = ?
    `,
            [
                delta,
                delta,
                new Date().toISOString(),
                'pending',
                'update',
                accountId
            ]
        );

    }

    static async getPendingSync() {

        const rows = await db.getAllAsync(
            `
    SELECT *
    FROM personal_accounts
    WHERE sync_status = 'pending'
    `
        );

        return rows;
    }

    static async update(
        id: string,
        data: {
            institution_id: string;
            user_id: string;
            type_id: string;
            name: string;
            color?: string;
            debit?: number;
            credit_limit?: number;
            credit_used?: number;
            available_credit?: number;
            payment_date?: number;
            start_billed_period?: number;
            end_billed_period?: number;
            available_total?: number;
            balance: number;
        }
    ) {

        await db.runAsync(
            `
    UPDATE personal_accounts
    SET
        institution_id = ?,
        user_id = ?,
        type_id = ?,
      name = ?,
      color = ?,
      debit = ?,
      credit_limit = ?,
      credit_used = ?,
      available_credit = ?,
      payment_date = ?,
      start_billed_period = ?,
      end_billed_period = ?,
      available_total = ?,
      balance = ?,
      sync_status = ?,
      sync_action = ?,
      updated_at = ?
    WHERE id = ?
    `,
            [
                data.institution_id,
                data.user_id,
                data.type_id,
                data.name,
                data.color || null,
                data.debit || null,
                data.credit_limit || null,
                data.credit_used || null,
                data.available_credit || null,
                data.payment_date || null,
                data.start_billed_period || null,
                data.end_billed_period || null,
                data.available_total || null,
                data.balance,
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
    UPDATE personal_accounts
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
    UPDATE personal_accounts
    SET sync_status = 'synced',
    sync_action = NULL
    WHERE id = ?
    `,
            [id]
        );
    }

}