import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../config/apiConfig';

export function useTransactions(filters: any = {}) {
  const { user, session } = useAuth();
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTransactions = useCallback(async () => {
    if (!user || !session) return;
    setLoading(true);
    setError(null);
    try {
      // Construir URL con parámetros de filtro
      let url = `${API_URL}/transactions`;
      const params = new URLSearchParams();


      if (filters.type_id) params.append('type_id', filters.type_id);
      if (filters.origin_account_id) params.append('origin_account_id', filters.origin_account_id);
      if (filters.limit) params.append('limit', filters.limit.toString());
      else params.append('limit', '10'); // default limit

      if (params.toString()) url += `?${params.toString()}`;

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${session}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        setError(errorData.message || 'Error fetching transactions');
        setLoading(false);
        return;
      }

      const data = await response.json();
      setTransactions(data);
    } catch (error) {
      console.error('Error fetching transactions:', error);
      setError('Error de conexión');
    } finally {
      setLoading(false);
    }
  }, [user, session, JSON.stringify(filters)]);

  useEffect(() => { fetchTransactions(); }, [fetchTransactions]);

  const createTransaction = async (payload: any) => {
    if (!session) return { data: null, error: { message: 'No autenticado' } };

    try {
      const response = await fetch(`${API_URL}/transactions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        return { data: null, error: { message: errorData.message || 'Error creating transaction' } };
      }

      const data = await response.json();
      setTransactions(prev => [data, ...prev]);
      return { data, error: null };
    } catch (error) {
      console.error('Error creating transaction:', error);
      return { data: null, error: { message: 'Error de conexión' } };
    }
  };

  const updateTransaction = async (id: string, payload: any) => {
    if (!session) return { data: null, error: { message: 'No autenticado' } };

    try {
      const response = await fetch(`${API_URL}/transactions/${id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${session}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        return { data: null, error: { message: errorData.message || 'Error updating transaction' } };
      }

      const data = await response.json();
      setTransactions(prev => prev.map((t: any) => String(t.id) === String(id) ? { ...t, ...data } : t));
      return { data, error: null };
    } catch (error) {
      console.error('Error updating transaction:', error);
      return { data: null, error: { message: 'Error de conexión' } };
    }
  };

  const deleteTransaction = async (id: string) => {
    if (!session) return { error: { message: 'No autenticado' } };

    try {
      const response = await fetch(`${API_URL}/transactions/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        return { error: { message: errorData.message || 'Error deleting transaction' } };
      }

      setTransactions(prev => prev.filter((t: any) => t.id !== id));
      return { error: null };
    } catch (error) {
      console.error('Error deleting transaction:', error);
      return { error: { message: 'Error de conexión' } };
    }
  };

  return { transactions, loading, error, fetchTransactions, createTransaction, updateTransaction, deleteTransaction };
}
