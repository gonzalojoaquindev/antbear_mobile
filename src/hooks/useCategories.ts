import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../config/apiConfig';

export function useCategories() {
  const { user, session } = useAuth();
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCategories = useCallback(async () => {
    if (!user || !session) return;

    try {
      const response = await fetch(`${API_URL}/categories`, {
        headers: {
          'Authorization': `Bearer ${session}`,
        },
      });

      if (!response.ok) {
        console.error('Error fetching categories:', response.statusText);
        return;
      }

      const data = await response.json();
      setCategories(data);
    } catch (error) {
      console.error('Error fetching categories:', error);
    } finally {
      setLoading(false);
    }
  }, [user, session]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  return { categories, fetchCategories, loading };
}
