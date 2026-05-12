import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../config/apiConfig';

export function useAccounts() {
  const { user, session } = useAuth();
  const [accounts, setAccounts] = useState<any[]>([]);
  const [accountTypes, setAccountTypes] = useState<any[]>([]);
  const [institutions, setInstitutions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAccountTypes = useCallback(async () => {
    if (!session) return;
    try {
      const response = await fetch(`${API_URL}/account-types`, {
        headers: {
          'Authorization': `Bearer ${session}`,
        },
      });

      if (!response.ok) {
        console.error('Error fetching account types:', response.statusText);
        return;
      }
      const data = await response.json();
      setAccountTypes(data);
    } catch (error) {
      console.error('Error fetching account types:', error);
    }
  }, [session]);

  const fetchInstitutions = useCallback(async () => {
    if (!session) return;
    try {
      const response = await fetch(`${API_URL}/institutions`, {
        headers: {
          'Authorization': `Bearer ${session}`,
        },
      });
      if (!response.ok) {
        console.error('Error fetching institutions:', response.statusText);
        return;
      }
      const data = await response.json();
      setInstitutions(data);
    } catch (error) {
      console.error('Error fetching institutions:', error);
    }
  }, [session]);

  const fetchAccounts = useCallback(async () => {
    if (!user || !session) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_URL}/accounts`, {
        headers: {
          'Authorization': `Bearer ${session}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        setError(errorData.message || 'Error fetching accounts');
        setLoading(false);
        return;
      }
      const data = await response.json();
      setAccounts(data);
    } catch (error) {
      console.error('Error fetching accounts:', error);
      setError('Error de conexión');
    } finally {
      setLoading(false);
    }
  }, [user, session]);

  useEffect(() => {
    fetchAccountTypes();
    fetchInstitutions();
    fetchAccounts();
  }, [fetchAccountTypes, fetchInstitutions, fetchAccounts]);

  // Credit type IDs: 2 = Crédito, 5 = Línea de crédito
  const CREDIT_TYPE_IDS = [2, 5];

  const isCredit = (typeId: number) => CREDIT_TYPE_IDS.includes(typeId);

  const createAccount = async (payload: any) => {
    if (!session) return { data: null, error: { message: 'No autenticado' } };

    try {
      const response = await fetch(`${API_URL}/accounts`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        return { data: null, error: { message: data.message || 'Error creando cuenta' } };
      }

      setAccounts(prev => [...prev, data]);
      return { data, error: null };
    } catch (error) {
      console.error('Error creando cuenta:', error);
      return { data: null, error: { message: 'Error de conexión' } };
    }
  };

  const updateAccount = async (id: string, payload: any) => {
    if (!session) return { data: null, error: { message: 'No autenticado' } };

    try {
      const response = await fetch(`${API_URL}/accounts/${id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${session}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ...payload, updated_at: new Date().toISOString() }),
      });

      const data = await response.json();
      if (!response.ok) {
        return { data: null, error: { message: data.message || 'Error actualizando cuenta' } };
      }

      setAccounts(prev => prev.map((a: any) => a.id === id ? data : a));
      return { data, error: null };
    } catch (error) {
      console.error('Error actualizando cuenta:', error);
      return { data: null, error: { message: 'Error de conexión' } };
    }
  };

  const deleteAccount = async (id: string) => {
    if (!session) {
      console.error('🔴 No hay sesión autenticada');
      return { error: { message: 'No autenticado' } };
    }

    try {
      const url = `${API_URL}/accounts/${id}`;
      console.log('🚀 DELETE request:', url);
      console.log('📨 Headers:', { 'Authorization': `Bearer ${session}` });

      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session}`,
        },
      });

      console.log('📥 Response status:', response.status);
      console.log('📥 Response ok:', response.ok);

      let data: any = null;
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
        console.log('📥 Response data:', data);
      }

      if (!response.ok) {
        console.error('❌ Error response:', data?.message);
        return { error: { message: data?.message || 'Error eliminando cuenta' } };
      }

      console.log('✅ Cuenta eliminada exitosamente');
      setAccounts(prev => prev.filter((a: any) => String(a.id) !== String(id)));
      return { error: null };
    } catch (error) {
      console.error('❌ Error eliminando cuenta:', error);
      return { error: { message: 'Error de conexión' } };
    }
  };

  const totals = accounts.reduce((acc, a) => ({
    totalDebit: acc.totalDebit + (parseFloat(a.debit) || 0),
    totalCredit: acc.totalCredit + (parseFloat(a.available_credit) || 0),
    totalBalance: acc.totalBalance + (parseFloat(a.balance) || 0),
    totalAvailable: acc.totalAvailable + (parseFloat(a.available_total) || 0),
  }), { totalDebit: 0, totalCredit: 0, totalBalance: 0, totalAvailable: 0 });

  return {
    accounts, accountTypes, institutions, loading, error,
    fetchAccounts, fetchInstitutions, createAccount, updateAccount, deleteAccount,
    totals, isCredit,
  };
}
