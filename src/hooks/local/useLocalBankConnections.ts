import { useCallback, useEffect, useState } from 'react';

import { useAuth } from '@/src/context/AuthContext';
import { useNetworkStatus } from '@/src/hooks/useNetworkStatus';
import { API_URL } from '@/src/config/apiConfig';
import { BankConnectionsRepository } from '@/src/repositories/BankConnectionsRepository';
import { syncEntity } from '@/src/services/bootstrap/syncEntity';

// Conectar un banco y resolverlo (POST /bank-connections/link-intent,
// POST /bank-connections, DELETE /bank-connections/:id) requiere que el
// backend hable con Fintoc usando la secret key — por eso son llamadas
// autenticadas directas, no el mecanismo genérico de push (mismo criterio
// que inviteMember en useLocalSharedBudgets). La lista en sí sí se mantiene
// offline-first: se lee del espejo local, poblado por pull.
export function useLocalBankConnections() {
    const { user, session } = useAuth();
    const { isInternetReachable } = useNetworkStatus();

    const [connections, setConnections] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const loadConnections = useCallback(async () => {
        const rows = await BankConnectionsRepository.getAll(user?.id);
        setConnections(rows as any[]);
    }, [user?.id]);

    useEffect(() => {
        setLoading(true);
        loadConnections().finally(() => setLoading(false));
    }, [loadConnections]);

    const refreshFromServer = useCallback(async () => {
        if (!isInternetReachable || !session) return;
        await syncEntity('bank_connections', session);
        await loadConnections();
    }, [isInternetReachable, session, loadConnections]);

    const createLinkIntent = useCallback(async () => {
        if (!isInternetReachable) {
            return { data: null, error: { message: 'Necesitas conexión a internet para conectar un banco' } };
        }
        try {
            const response = await fetch(`${API_URL}/bank-connections/link-intent`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${session}` },
            });
            const data = await response.json();
            if (!response.ok) {
                return { data: null, error: { message: data.message || 'No se pudo iniciar la conexión bancaria' } };
            }
            return { data, error: null };
        } catch (err: any) {
            return { data: null, error: { message: err?.message || 'Error de conexión' } };
        }
    }, [isInternetReachable, session]);

    // El widget embebido (WebView) solo avisa "succeeded", sin datos — hay
    // que consultar el link_intent hasta que Fintoc le haya poblado el
    // exchange_token (ver GET /bank-connections/link-intents/:id).
    const waitForExchangeToken = useCallback(async (intentId: string, { attempts = 6, delayMs = 1500 } = {}) => {
        for (let i = 0; i < attempts; i++) {
            try {
                const response = await fetch(`${API_URL}/bank-connections/link-intents/${intentId}`, {
                    headers: { Authorization: `Bearer ${session}` },
                });
                const data = await response.json();
                if (response.ok && data.exchange_token) {
                    return { data: data.exchange_token, error: null };
                }
            } catch (err) {
                // reintenta igual, puede ser un hiccup de red pasajero
            }
            await new Promise(resolve => setTimeout(resolve, delayMs));
        }
        return { data: null, error: { message: 'La conexión con el banco está tardando más de lo esperado' } };
    }, [session]);

    const registerConnection = useCallback(async (payload: { exchange_token: string; personal_account_id: string }) => {
        if (!isInternetReachable) {
            return { data: null, error: { message: 'Necesitas conexión a internet para conectar un banco' } };
        }
        try {
            const response = await fetch(`${API_URL}/bank-connections`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session}` },
                body: JSON.stringify(payload),
            });
            const data = await response.json();
            if (!response.ok) {
                return { data: null, error: { message: data.message || 'No se pudo conectar la cuenta bancaria' } };
            }
            await BankConnectionsRepository.upsertOne(data);
            await loadConnections();
            return { data, error: null };
        } catch (err: any) {
            return { data: null, error: { message: err?.message || 'Error de conexión' } };
        }
    }, [isInternetReachable, session, loadConnections]);

    const revokeConnection = useCallback(async (id: string) => {
        if (!isInternetReachable) {
            return { error: { message: 'Necesitas conexión a internet para desconectar un banco' } };
        }
        try {
            const response = await fetch(`${API_URL}/bank-connections/${id}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${session}` },
            });
            const data = await response.json();
            if (!response.ok) {
                return { error: { message: data.message || 'No se pudo desconectar el banco' } };
            }
            await BankConnectionsRepository.markRevokedLocally(id);
            await loadConnections();
            return { error: null };
        } catch (err: any) {
            return { error: { message: err?.message || 'Error de conexión' } };
        }
    }, [isInternetReachable, session, loadConnections]);

    return {
        connections,
        loading,
        loadConnections,
        refreshFromServer,
        createLinkIntent,
        waitForExchangeToken,
        registerConnection,
        revokeConnection,
    };
}
