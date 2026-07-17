// src/hooks/useLocalAccounts.ts

import { useState, useEffect, useCallback } from 'react';
import * as Crypto from 'expo-crypto';

import { useAuth } from '@/src/context/AuthContext';
import { PersonalAccountsRepository } from '@/src/repositories/PersonalAccountsRepository';
import { db } from '@/src/database/db';

export function useLocalAccounts() {

    const { user } = useAuth();
    const [accounts, setAccounts] = useState<any[]>([]);
    const [accountTypes, setAccountTypes] = useState<any[]>([]);
    const [institutions, setInstitutions] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    /* =====================================================
       LOAD FROM SQLITE
    ===================================================== */

    const fetchAccounts = useCallback(
        async () => {
            console.log('🔄 Cargando cuentas desde SQLite...');
            try {
                setLoading(true);

                if (!user?.id) {
                    setAccounts([]);
                    return;
                }

                const data =
                    await PersonalAccountsRepository.getAll(user.id);

                setAccounts(data as any[]);
            } catch (err) {
                console.error('❌ Error loading accounts from SQLite', err);
                setError('Error cargando cuentas');
            } finally {
                setLoading(false);
            }
        },
        [user?.id]
    );

    const fetchAccountTypes =
        useCallback(async () => {

            try {
                const data =
                    await db.getAllAsync(`
            SELECT *
            FROM system_types
            where group_name = 'personal_account_types'
            ORDER BY name ASC
          `);
                setAccountTypes(data as any[]);

            } catch (err) {
                console.error(
                    '❌ Error loading account types',
                    err
                );
            }


        }, []);

    const fetchInstitutions =
        useCallback(async () => {

            try {
                const data =
                    await db.getAllAsync(`
            SELECT *
            FROM institutions
            ORDER BY name ASC
          `);
                setInstitutions(data as any[]);
            } catch (err) {
                console.error(
                    '❌ Error loading institutions',
                    err
                );
            }
        }, []);

    /* =====================================================
       INITIAL LOAD
    ===================================================== */

    useEffect(() => {

        fetchAccountTypes();
        fetchInstitutions();
        fetchAccounts();

    }, [
        fetchAccountTypes,
        fetchInstitutions,
        fetchAccounts
    ]);

    /* =====================================================
       CREATE
    ===================================================== */

    const createAccount = async (payload: any) => {
        try {
            console.log('Creando cuenta con payload:', payload);
            const id =
                Crypto.randomUUID();
            await db.runAsync(
                `
        INSERT INTO personal_accounts (
          id,
          user_id,
          institution_id,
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
          created_at,
          updated_at
        )
        VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
        `,
                [
                    id,
                    user?.id,
                    payload.institution_id,
                    payload.type_id,
                    payload.name,
                    payload.color,
                    payload.debit || 0,
                    payload.credit_limit || 0,
                    payload.credit_used || 0,
                    payload.available_credit || 0,
                    payload.payment_date || null,
                    payload.start_billed_period || null,
                    payload.end_billed_period || null,
                    payload.available_total || 0,
                    payload.balance || 0,
                    'pending',
                    'create',
                    new Date().toISOString(),
                    new Date().toISOString(),
                ]
            );

            await fetchAccounts();

            return {
                data: true,
                error: null
            };

        } catch (err) {

            console.error(
                '❌ Error creating account',
                err
            );

            return {
                data: null,
                error: {
                    message:
                        'Error creando cuenta'
                }
            };

        }

    };

    /* =====================================================
       UPDATE
    ===================================================== */

    const updateAccount = async (
        id: string,
        payload: any
    ) => {

        try {

            await db.runAsync(
                `
        UPDATE personal_accounts
        SET
          institution_id = ?,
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
          description = ?,
          sync_status = ?,
          sync_action = ?,
          updated_at = ?
        WHERE id = ?
        `,
                [
                    payload.institution_id,
                    payload.type_id,
                    payload.name,
                    payload.color,
                    payload.debit || 0,
                    payload.credit_limit || 0,
                    payload.credit_used || 0,
                    payload.available_credit || 0,
                    payload.payment_date || null,
                    payload.start_billed_period || null,
                    payload.end_billed_period || null,
                    payload.available_total || 0,
                    payload.balance || 0,
                    payload.description || null,
                    'pending',
                    'update',
                    new Date().toISOString(),
                    id
                ]
            );

            await fetchAccounts();

            return {
                data: true,
                error: null
            };

        } catch (err) {

            console.error(
                '❌ Error updating account',
                err
            );

            return {
                data: null,
                error: {
                    message:
                        'Error actualizando cuenta'
                }
            };

        }

    };

    /* =====================================================
       DELETE
    ===================================================== */

    const deleteAccount = async (
        id: string
    ) => {

        try {

            await db.runAsync(
                `
        UPDATE personal_accounts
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

            await fetchAccounts();

            return {
                error: null
            };

        } catch (err) {

            console.error(
                '❌ Error deleting account',
                err
            );

            return {
                error: {
                    message:
                        'Error eliminando cuenta'
                }
            };

        }

    };

    /* =====================================================
       TOTALS
    ===================================================== */

    const totals =
        accounts.reduce(
            (acc, a) => ({

                totalDebit:
                    acc.totalDebit +
                    (parseFloat(a.debit) || 0),

                totalCredit:
                    acc.totalCredit +
                    (parseFloat(a.available_credit) || 0),

                totalBalance:
                    acc.totalBalance +
                    (parseFloat(a.balance) || 0),

                totalAvailable:
                    acc.totalAvailable +
                    (parseFloat(a.available_total) || 0),

            }),
            {
                totalDebit: 0,
                totalCredit: 0,
                totalBalance: 0,
                totalAvailable: 0
            }
        );

    /* =====================================================
       HELPERS
    ===================================================== */

    const CREDIT_TYPE_IDS = [2, 5];

    const isCredit = (
        typeId: number | string
    ) =>
        CREDIT_TYPE_IDS.includes(Number(typeId));

    return {

        accounts,
        accountTypes,
        institutions,
        loading,
        error,

        fetchAccounts,
        fetchAccountTypes,
        fetchInstitutions,

        createAccount,
        updateAccount,
        deleteAccount,

        totals,
        isCredit,

        reload: fetchAccounts,
    };
}