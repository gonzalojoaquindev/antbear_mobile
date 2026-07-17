import { db } from '@/src/database/db';

export class ComparisonRepository {

    static async getAll(userId: string) {

        console.log("Obteniendo comparación local...");

        const rows = await db.getAllAsync(
            `
            SELECT *
            FROM scheduled_vs_real
            WHERE user_id = ?
            ORDER BY planned_date DESC
            LIMIT 50
            `,
            [userId]
        );

        return rows;
    }

}