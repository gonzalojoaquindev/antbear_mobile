/* 
CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY NOT NULL,

    origin_account_id TEXT,
    destination_account_id TEXT,

    category_id TEXT,
    user_id TEXT,
    benefited_id TEXT,

    type_id TEXT,
    is_transfer INTEGER DEFAULT 0

    scheduled_id TEXT,

    comments TEXT,
    description TEXT,

    scheduled INTEGER DEFAULT 0
    paid_at TEXT,
    date TEXT,

    amount REAL NOT NULL DEFAULT 0,

    sync_status TEXT,
    sync_action TEXT,

    created_at TEXT,
    updated_at TEXT,
    deleted_at TEXT,

    FOREIGN KEY (origin_account_id) REFERENCES personal_accounts(id),
    FOREIGN KEY (destination_account_id) REFERENCES personal_accounts(id),
    FOREIGN KEY (category_id) REFERENCES categories(id),
    FOREIGN KEY (benefited_id) REFERENCES benefited(id),
    FOREIGN KEY (scheduled_id) REFERENCES planned_transactions(id)
*/

import * as Crypto from 'expo-crypto';
import { db } from '@/src/database/db';

export class TransactionsRepository {

    static async create(data: {
        origin_account_id: string;
        destination_account_id: string;
        category_id: string;
        user_id: string;
        benefited_id: string;
        type_id: string;
        is_transfer?: boolean;
        scheduled_id?: string;
        comments?: string;
        description?: string;
        scheduled?: boolean;
        paid_at?: string;
        date: string;
        amount: number;

    }) {


        const id = Crypto.randomUUID();

        await db.runAsync(
            `
      INSERT INTO transactions (
        id,
        origin_account_id,
        destination_account_id,
        category_id,
        user_id,
        benefited_id,
        type_id,
        is_transfer,
        scheduled_id,
        comments,
        description,
        scheduled,
        paid_at,
        date,
        amount,
        sync_status,
        sync_action,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
            [
                id,
                data.origin_account_id,
                data.destination_account_id,
                data.category_id,
                data.user_id,
                data.benefited_id,
                data.type_id,
                data.is_transfer ? 1 : 0,
                data.scheduled_id || null,
                data.comments || null,
                data.description || null,
                data.scheduled ? 1 : 0,
                data.paid_at || null,
                data.date,
                data.amount,
                'pending',
                'create',
                new Date().toISOString()
            ]
        );

        return id;
    }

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
      FROM transactions
      WHERE ${conditions.join(' AND ')}
      ORDER BY created_at DESC
      `,
            params
        );

        return rows;
    }

    static async getPendingSync() {

        const rows = await db.getAllAsync(
            `
    SELECT *
    FROM transactions
    WHERE sync_status = 'pending'
    `
        );

        return rows;
    }

    static async update(
        id: string,
        data: {
            origin_account_id: string;
            destination_account_id: string;
            category_id: string;
            user_id: string;
            benefited_id: string;
            type_id: string;
            is_transfer?: boolean;
            scheduled_id?: string;
            comments?: string;
            description?: string;
            scheduled?: boolean;
            paid_at?: string;
            date: string;
            amount: number;
        }
    ) {

        await db.runAsync(
            `
    UPDATE transactions
    SET
        origin_account_id = ?,
        destination_account_id = ?,
        category_id = ?,
        user_id = ?,
        benefited_id = ?,  
        type_id = ?,
        is_transfer = ?,
        scheduled_id = ?,
        comments = ?,
        description = ?,
        scheduled = ?,
        paid_at = ?,
        date = ?,
      sync_status = ?,
      sync_action = ?,
      updated_at = ?
    WHERE id = ?
    `,
            [
                data.origin_account_id,
                data.destination_account_id,
                data.category_id,
                data.user_id,
                data.benefited_id,
                data.type_id,
                data.is_transfer ? 1 : 0,
                data.scheduled_id || null,
                data.comments || null,
                data.description || null,
                data.scheduled ? 1 : 0,
                data.paid_at || null,
                data.date,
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
    UPDATE transactions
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
    UPDATE transactions
    SET sync_status = 'synced',
    sync_action = NULL
    WHERE id = ?
    `,
            [id]
        );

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
        console.log("TYPOS transacciones obtenidos:", rows);
        return rows;
    }
}