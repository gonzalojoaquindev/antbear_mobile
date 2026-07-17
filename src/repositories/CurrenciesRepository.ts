import * as Crypto from 'expo-crypto';
import { db } from '@/src/database/db';

export class CurrenciesRepository {

    static async create(data: {
        code: string;
        name?: string;
        flag?: string;
        symbol?: string;
        id_default?: string;

    }) {

        const id = Crypto.randomUUID();

        await db.runAsync(
            `
      INSERT INTO Currencies (
        id,
        code,
        name,
        flag,
        symbol,
        is_default,
        sync_status,
        sync_action,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?,?)
      `,
            [
                id,
                data.code,
                data.name || null,
                data.flag || null,
                data.symbol || null,
                data.id_default || null,
                'pending',
                'create',
                new Date().toISOString()
            ]
        );

        return id;
    }

    static async getAll() {
        console.log("obteniendo monedas de forma local...");

        const rows = await db.getAllAsync(
            `
      SELECT *
      FROM Currencies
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
    FROM Currencies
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
            symbol?: string;
            is_default?: string;
        }
    ) {

        await db.runAsync(
            `
    UPDATE Currencies
    SET
      code = ?,
      name = ?,
      flag = ?,
      symbol = ?,
      is_default = ?,
      sync_status = ?,
      sync_action = ?,
      updated_at = ?
    WHERE id = ?
    `,
            [
                data.code,
                data.name || null,
                data.flag || null,
                data.symbol || null,
                data.is_default || null,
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
    UPDATE Currencies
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
    UPDATE Currencies
    SET sync_status = 'synced'
    WHERE id = ?
    `,
            [id]
        );

    }


}
