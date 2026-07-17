import * as Crypto from 'expo-crypto';
import { db } from '@/src/database/db';

export class SystemTypesRepository {

    static async create(data: {
        group_name: string;
        code?: string;
        name?: string;
        description?: string;
    }) {

        const id = Crypto.randomUUID();

        await db.runAsync(
            `
      INSERT INTO system_types (
        id,
        group_name,
        code,
        name,
        description,
        sync_status,
        sync_action,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
            [
                id,
                data.group_name,
                data.code || null,
                data.name || null,
                data.description || null,
                'pending',
                'create',
                new Date().toISOString()
            ]
        );

        return id;
    }

    static async getAll() {
        console.log("obteniendo beneficiados de forma local...");
        const rows = await db.getAllAsync(
            `
            SELECT *
            FROM system_types
            WHERE deleted_at IS NULL
            ORDER BY created_at DESC
      `
        );
        /*     console.log("Beneficiados obtenidos:", rows); */

        return rows;
    }

    static async getPendingSync() {

        const rows = await db.getAllAsync(
            `
    SELECT *
    FROM system_types
    WHERE sync_status = 'pending'
    `
        );

        return rows;
    }

    static async update(
        id: string,
        data: {
            group_name: string;
            code?: string;
            name?: string;
            description?: string;
        }
    ) {

        await db.runAsync(
            `
            UPDATE system_types
            SET
            group_name = ?,
            code = ?,
            name = ?,
            description = ?,
            sync_status = ?,
            sync_action = ?,
            updated_at = ?
            WHERE id = ?
            `,
            [
                data.group_name,
                data.code || null,
                data.name || null,
                data.description || null,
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
            UPDATE system_types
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
    UPDATE system_types
    SET sync_status = 'synced'
    WHERE id = ?
    `,
            [id]
        );

    }


}
