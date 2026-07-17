import * as Crypto from 'expo-crypto';
import { db } from '@/src/database/db';

export class CategoriesRepository {

    static async create(data: {
        name: string;
        description?: string;
        color?: string;
        icon?: string;

    }) {

        const id = Crypto.randomUUID();

        await db.runAsync(
            `
      INSERT INTO Categories (
        id,
        name,
        description,
        icon,
        color
        sync_status,
        sync_action,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
            [
                id,
                data.name,
                data.description || null,
                data.icon || null,
                data.color || null,
                'pending',
                'create',
                new Date().toISOString()
            ]
        );

        return id;
    }

    static async getAll() {
        console.log("obteniendo categorias de forma local...");

        const rows = await db.getAllAsync(
            `
      SELECT *
      FROM Categories
      WHERE deleted_at IS NULL
      ORDER BY created_at DESC
      `
        );
        /*   console.log("Categorias obtenidas:", rows); */
        return rows;
    }

    static async getPendingSync() {

        const rows = await db.getAllAsync(
            `
    SELECT *
    FROM Categories
    WHERE sync_status = 'pending'
    `
        );

        return rows;
    }

    static async update(
        id: string,
        data: {
            name: string;
            description?: string;
            icon?: string;
            color?: string;
        }
    ) {

        await db.runAsync(
            `
    UPDATE Categories
    SET
      name = ?,
      description = ?,
      icon = ?,
      color = ?,
      sync_status = ?,
      sync_action = ?,
      updated_at = ?
    WHERE id = ?
    `,
            [
                data.name,
                data.description || null,
                data.icon || null,
                data.color || null,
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
    UPDATE Categories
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
    UPDATE Categories
    SET sync_status = 'synced'
    WHERE id = ?
    `,
            [id]
        );

    }


}