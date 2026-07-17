import * as Crypto from 'expo-crypto';
import { db } from '@/src/database/db';

export class BenefitedRepository {

    static async create(data: {
        user_id?: string;
        name: string;
        type?: string;
        birthday?: string;
        img?: string;
    }) {

        const id = Crypto.randomUUID();

        await db.runAsync(
            `
      INSERT INTO benefited (
        id,
        user_id,
        name,
        birthday,
        img,
        type,
        sync_status,
        sync_action,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
            [
                id,
                data.user_id || null,
                data.name,
                data.birthday || null,
                data.img || null,
                data.type || null,
                'pending',
                'create',
                new Date().toISOString()
            ]
        );

        return id;
    }

    static async getAll(userId?: string) {
        console.log("obteniendo beneficiados de forma local...");

        const conditions = ['deleted_at IS NULL'];
        const params: any[] = [];

        if (userId) {
            conditions.push('user_id = ?');
            params.push(userId);
        }

        const rows = await db.getAllAsync(
            `
            SELECT *
            FROM benefited
            WHERE ${conditions.join(' AND ')}
            ORDER BY name DESC
      `,
            params
        );

        return rows;
    }

    static async getPendingSync() {

        const rows = await db.getAllAsync(
            `
    SELECT *
    FROM benefited
    WHERE sync_status = 'pending'
    `
        );

        return rows;
    }

    static async update(
        id: string,
        data: {
            name: string;
            type?: string;
            birthday?: string;
            img?: string;
        }
    ) {

        await db.runAsync(
            `
    UPDATE benefited
    SET
      name = ?,
      birthday = ?,
      img = ?,
      type = ?,
      sync_status = ?,
      sync_action = ?,
      updated_at = ?
    WHERE id = ?
    `,
            [
                data.name,
                data.birthday || null,
                data.img || null,
                data.type || null,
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
    UPDATE benefited
    SET
      deleted_at = ?,
      sync_status = ?,
        sync_action = ?
    WHERE id = ?
    `,
            [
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
    UPDATE benefited
    SET sync_status = 'synced'
    WHERE id = ?
    `,
            [id]
        );

    }


}