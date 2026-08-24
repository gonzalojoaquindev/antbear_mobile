import { useCallback, useEffect, useState } from 'react';
import * as Crypto from 'expo-crypto';

import { useAuth } from '@/src/context/AuthContext';
import { useNetworkStatus } from '@/src/hooks/useNetworkStatus';
import { API_URL } from '@/src/config/apiConfig';
import { ImportedMovementsRepository } from '@/src/repositories/ImportedMovementsRepository';
import { ScheduledTransactionsRepository } from '@/src/repositories/ScheduledTransactionsRepository';
import { syncEntity } from '@/src/services/bootstrap/syncEntity';
import { useLocalTransactions } from '@/src/hooks/local/useLocalTransactions';

// Bandeja de revisión de movimientos importados desde Fintoc. La única
// mutación posible desde acá es "resolver" un movimiento — nunca se escribe
// al ledger sin que el usuario confirme, así que confirmMovement reutiliza
// createTransaction tal cual lo usa el resto de la app (mismo efecto sobre
// saldos) y recién después cierra el ciclo del import vía /resolve.
export function useLocalImportedMovements() {
    const { user, session } = useAuth();
    const { isInternetReachable } = useNetworkStatus();
    const { createTransaction } = useLocalTransactions();

    const [movements, setMovements] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const loadMovements = useCallback(async () => {
        const rows = await ImportedMovementsRepository.getPending(user?.id);
        setMovements(rows as any[]);
    }, [user?.id]);

    useEffect(() => {
        setLoading(true);
        loadMovements().finally(() => setLoading(false));
    }, [loadMovements]);

    const refreshFromServer = useCallback(async () => {
        if (!isInternetReachable || !session) return;
        await syncEntity('imported_movements', session);
        await loadMovements();
    }, [isInternetReachable, session, loadMovements]);

    const resolveMovement = useCallback(async (
        id: string,
        payload: { status: 'confirmed' | 'dismissed'; transaction_id?: string }
    ) => {
        if (!isInternetReachable) {
            return { error: { message: 'Necesitas conexión a internet para resolver este movimiento' } };
        }
        try {
            const response = await fetch(`${API_URL}/imported-movements/${id}/resolve`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session}` },
                body: JSON.stringify(payload),
            });
            const data = await response.json();
            if (!response.ok) {
                return { error: { message: data.message || 'No se pudo resolver el movimiento' } };
            }
            return { error: null };
        } catch (err: any) {
            return { error: { message: err?.message || 'Error de conexión' } };
        }
    }, [isInternetReachable, session]);

    // payload: el mismo shape que ya arma MarkPaidModal / NewTransactionForm
    // para createTransaction (type_id, origin_account_id, category_id, etc.).
    const confirmMovement = useCallback(async (movement: any, payload: any) => {
        const id = Crypto.randomUUID();
        const result = await createTransaction({ ...payload, id });
        if (result.error) {
            return result;
        }

        const resolved = await resolveMovement(movement.id, { status: 'confirmed', transaction_id: id });
        if (resolved.error) {
            return { data: null, error: resolved.error };
        }

        await ImportedMovementsRepository.markResolvedLocally(movement.id, 'confirmed', id);
        await loadMovements();

        return { data: true, error: null };
    }, [createTransaction, resolveMovement, loadMovements]);

    // Caso feliz: el motor de matching del backend ya asoció el movimiento a
    // una cuota pendiente (match_status='matched_schedule'). Mismo efecto que
    // "marcar cuota pagada" en planning.tsx (createTransaction + markAsPaid),
    // solo que acá el ciclo también cierra el import.
    const confirmMatchedMovement = useCallback(async (movement: any, scheduledId: string, payload: any) => {
        const id = Crypto.randomUUID();
        const execution_date = payload.execution_date || new Date().toISOString();

        const result = await createTransaction({ ...payload, id, scheduled_id: scheduledId, execution_date });
        if (result.error) {
            return result;
        }

        await ScheduledTransactionsRepository.markAsPaid(scheduledId, execution_date);

        const resolved = await resolveMovement(movement.id, { status: 'confirmed', transaction_id: id });
        if (resolved.error) {
            return { data: null, error: resolved.error };
        }

        await ImportedMovementsRepository.markResolvedLocally(movement.id, 'confirmed', id);
        await loadMovements();

        return { data: true, error: null };
    }, [createTransaction, resolveMovement, loadMovements]);

    const dismissMovement = useCallback(async (movement: any) => {
        const resolved = await resolveMovement(movement.id, { status: 'dismissed' });
        if (resolved.error) {
            return resolved;
        }

        await ImportedMovementsRepository.markResolvedLocally(movement.id, 'dismissed', null);
        await loadMovements();

        return { error: null };
    }, [resolveMovement, loadMovements]);

    return {
        movements,
        loading,
        loadMovements,
        refreshFromServer,
        confirmMovement,
        confirmMatchedMovement,
        dismissMovement,
    };
}
