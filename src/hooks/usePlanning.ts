import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../config/apiConfig';

export function usePlanning() {
  const { user, session } = useAuth();
  const [planned, setPlanned] = useState<any[]>([]);
  const [scheduled, setScheduled] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPlanned = useCallback(async () => {
    if (!user || !session) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_URL}/planned-transactions`, {
        headers: {
          'Authorization': `Bearer ${session}`,
        },
      });

      if (!response.ok) {
        console.error('Error fetching planned:', response.statusText);
        setError('Error cargando planificaciones');
        return;
      }

      const data = await response.json();
      setPlanned(data);
    } catch (err) {
      console.error('Error fetching planned:', err);
      setError('Error de conexión');
    } finally {
      setLoading(false);
    }
  }, [user, session]);

  const fetchScheduled = useCallback(async () => {
    if (!user || !session) return;
    try {
      const response = await fetch(`${API_URL}/scheduled-transactions`, {
        headers: {
          'Authorization': `Bearer ${session}`,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error fetching scheduled - Status:', response.status, 'Response:', errorText);
        return;
      }

      const data = await response.json();
      setScheduled(data || []);
    } catch (err: any) {
      console.error('Error fetching scheduled - Exception:', err?.message || err);
    }
  }, [user, session]);

  useEffect(() => {
    fetchPlanned();
    fetchScheduled();
  }, [fetchPlanned, fetchScheduled]);

  const createPlanned = async (payload: any) => {
    if (!user || !session) return { data: null, error: { message: 'No autenticado' } };

    try {
      const response = await fetch(`${API_URL}/planned-transactions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        return { data: null, error: { message: errorData.message || 'Error creando planificación' } };
      }

      const data = await response.json();
      setPlanned(prev => [data, ...prev]);
      return { data, error: null };
    } catch (error) {
      console.error('Error creating planned:', error);
      return { data: null, error: { message: 'Error de conexión' } };
    }
  };

  const updateScheduled = async (id: string, payload: any) => {
    if (!user || !session) return { data: null, error: { message: 'No autenticado' } };

    try {
      const response = await fetch(`${API_URL}/scheduled-transactions/${id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${session}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        return { data: null, error: { message: errorData.message || 'Error actualizando' } };
      }

      const data = await response.json();
      setScheduled(prev => prev.map((s: any) => s.id === id ? { ...s, ...data } : s));
      return { data, error: null };
    } catch (error) {
      console.error('Error updating scheduled:', error);
      return { data: null, error: { message: 'Error de conexión' } };
    }
  };

  const updatePlanned = async (id: string, payload: any) => {

    if (!user || !session) return { data: null, error: { message: 'No autenticado' } };

    const rsponse = await fetch(`${API_URL}/planned-transactions/${id}`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${session}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!rsponse.ok) {
      const errorData = await rsponse.json();
      return { data: null, error: { message: errorData.message || 'Error actualizando' } };
    }
    const data = await rsponse.json();
    setPlanned(prev => prev.map((p: any) => p.id === id ? data : p));
    return { data, error: null };


  };

  const deletePlanned = async (id: string) => {
    if (!user || !session) return { error: { message: 'No autenticado' } };

    try {
      const response = await fetch(`${API_URL}/planned-transactions/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        return { error: { message: errorData.message || 'Error eliminando' } };
      }

      setPlanned(prev => prev.filter((p: any) => p.id !== id));
      setScheduled(prev => prev.filter((s: any) => s.planned_transaction_id !== id));
      return { error: null };
    } catch (error) {
      console.error('Error deleting planned:', error);
      return { error: { message: 'Error de conexión' } };
    }
  };

  return { planned, scheduled, loading, error, fetchPlanned, fetchScheduled, createPlanned, updatePlanned, updateScheduled, deletePlanned };
}

