import * as Crypto from 'expo-crypto';
import { db } from '@/src/database/db';

export class CountriesRepository {

    static async create(data: {
        code: string;
        name?: string;
        flag?: string;
        currency_code?: string;

    }) {

        const id = Crypto.randomUUID();

        await db.runAsync(
            `
      INSERT INTO Countries (
        id,
        code,
        name,
        flag,
        currency_code,
        sync_status,
        sync_action,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
            [
                id,
                data.code,
                data.name || null,
                data.flag || null,
                data.currency_code || null,
                'pending',
                'create',
                new Date().toISOString()
            ]
        );

        return id;
    }

    static async getAll() {
        console.log("obteniendo paises de forma local...");

        const rows = await db.getAllAsync(
            `
      SELECT *
      FROM Countries
      WHERE deleted_at IS NULL
      ORDER BY name ASC
      `
        );
        console.log("2. consulta terminada", rows.length);
        return rows;
    }

    static async getPendingSync() {

        const rows = await db.getAllAsync(
            `
    SELECT *
    FROM Countries
    WHERE sync_status = 'pending'
    `
        );

        return rows;
    }

    static async update(
        id: string,
        data: {
            code: string;
            name?: string;
            flag?: string;
            currency_code?: string;
        }
    ) {

        await db.runAsync(
            `
    UPDATE Countries
    SET
      code = ?,
      name = ?,
      flag = ?,
      currency_code = ?,
      sync_status = ?,
      sync_action = ?,
      updated_at = ?
    WHERE id = ?
    `,
            [
                data.code,
                data.name || null,
                data.flag || null,
                data.currency_code || null,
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
    UPDATE Countries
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
    UPDATE Countries
    SET sync_status = 'synced'
    WHERE id = ?
    `,
            [id]
        );

    }


}
