import * as Crypto from 'expo-crypto';
import { db } from '@/src/database/db';

export enum SyncStatus {
    PENDING = 'pending',
    SYNCED = 'synced'
}

export enum SyncAction {
    CREATE = 'create',
    UPDATE = 'update',
    DELETE = 'delete'
}

export type Subcategory = {
    id: string;
    name: string;
    description?: string | null;
    icon?: string | null;
    category_id?: string | null;

    sync_status: SyncStatus;
    sync_action?: SyncAction | null;

    created_at: string;
    updated_at?: string | null;
    deleted_at?: string | null;
};

export class SubcategoriesRepository {

    static async create(data: {
        name: string;
        description?: string;
        category_id?: string;
        icon?: string;
    }) {

        const id = Crypto.randomUUID();
        const now = new Date().toISOString();

        await db.runAsync(
            `
            INSERT INTO subcategories (
                id,
                name,
                description,
                icon,
                category_id,
                sync_status,
                sync_action,
                created_at,
                updated_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `,
            [
                id,
                data.name,
                data.description || null,
                data.icon || null,
                data.category_id || null,
                SyncStatus.PENDING,
                SyncAction.CREATE,
                now,
                now
            ]
        );

        return id;
    }

    static async getAll(): Promise<Subcategory[]> {

        const rows = await db.getAllAsync<Subcategory>(
            `
            SELECT *
            FROM subcategories
            WHERE deleted_at IS NULL
            ORDER BY created_at DESC
            `
        );
        /*  console.log("Subcategorias obtenidas:", rows); */

        return rows;
    }

    static async getById(id: string): Promise<Subcategory | null> {

        const row = await db.getFirstAsync<Subcategory>(
            `
            SELECT *
            FROM subcategories
            WHERE id = ?
            `,
            [id]
        );

        return row || null;
    }

    static async getPendingSync(): Promise<Subcategory[]> {

        const rows = await db.getAllAsync<Subcategory>(
            `
            SELECT *
            FROM subcategories
            WHERE sync_status = ?
            `,
            [SyncStatus.PENDING]
        );

        return rows;
    }

    static async update(
        id: string,
        data: {
            name: string;
            description?: string;
            icon?: string;
            category_id?: string;
        }
    ) {

        const current = await this.getById(id);

        if (!current) {
            throw new Error('Subcategory not found');
        }

        const syncAction =
            current.sync_action === SyncAction.CREATE
                ? SyncAction.CREATE
                : SyncAction.UPDATE;

        await db.runAsync(
            `
            UPDATE subcategories
            SET
                name = ?,
                description = ?,
                icon = ?,
                category_id = ?,
                sync_status = ?,
                sync_action = ?,
                updated_at = ?
            WHERE id = ?
            `,
            [
                data.name,
                data.description || null,
                data.icon || null,
                data.category_id || null,
                SyncStatus.PENDING,
                syncAction,
                new Date().toISOString(),
                id
            ]
        );

    }

    static async softDelete(id: string) {

        const current = await this.getById(id);

        if (!current) {
            throw new Error('Subcategory not found');
        }

        const syncAction =
            current.sync_action === SyncAction.CREATE
                ? SyncAction.CREATE
                : SyncAction.DELETE;

        await db.runAsync(
            `
            UPDATE subcategories
            SET
                deleted_at = ?,
                sync_status = ?,
                sync_action = ?,
                updated_at = ?
            WHERE id = ?
            `,
            [
                new Date().toISOString(),
                SyncStatus.PENDING,
                syncAction,
                new Date().toISOString(),
                id
            ]
        );

    }

    static async markAsSynced(id: string) {

        await db.runAsync(
            `
            UPDATE subcategories
            SET
                sync_status = ?,
                sync_action = NULL
            WHERE id = ?
            `,
            [
                SyncStatus.SYNCED,
                id
            ]
        );

    }

}