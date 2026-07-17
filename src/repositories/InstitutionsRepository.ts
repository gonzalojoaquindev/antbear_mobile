import { db } from '../database/db';

export class InstitutionsRepository {

    static async create(data: any) {

        await db.runAsync(
            `
            INSERT INTO institutions (
                id,
                name,
                type,
                country,
                website,
                phone,
                color,
                created_at,
                sync_status,
                sync_action
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `,
            [
                data.id,
                data.name,
                data.type,
                data.country,
                data.website,
                data.phone,
                data.color,
                data.created_at,
                'pending',
                'create'
            ]
        );

    }

    static async getAll() {
        console.log("obteniendo instituciones de forma local...");
        const institutions = await db.getAllAsync(`
   
            SELECT *
            FROM institutions
            WHERE deleted_at IS NULL
            ORDER BY name ASC
        `);

        console.log("instituciones obtenidas de forma local:", institutions);
        return institutions;

    }



    static async update(id: string, data: any) {

        await db.runAsync(
            `
            UPDATE institutions
            SET
                name = ?,
                type = ?,
                country = ?,
                website = ?,
                phone = ?,
                color = ?,
                updated_at = ?,
                sync_status = ?,
                sync_action = ?
            WHERE id = ?
            `,
            [
                data.name,
                data.type,
                data.country,
                data.website,
                data.phone,
                data.color,
                new Date().toISOString(),
                'pending',
                'update',
                id
            ]
        );

    }

    async delete(id: string) {

        await db.runAsync(
            `
            UPDATE institutions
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

    static async getPendingSync() {

        const rows = await db.getAllAsync(
            `
    SELECT *
    FROM institutions
    WHERE sync_status = 'pending'
    `
        );

        return rows;
    }

};