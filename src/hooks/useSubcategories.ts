import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../config/apiConfig';

export function useSubcategories() {
    const { user, session } = useAuth();
    const [subcategories, setSubcategories] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchSubcategories = useCallback(async () => {
        if (!user || !session) return;

        try {
            const response = await fetch(`${API_URL}/subcategories`, {
                headers: {
                    'Authorization': `Bearer ${session}`,
                },
            });

            if (!response.ok) {
                console.error('Error fetching subcategories:', response.statusText);
                return;
            }

            const data = await response.json();
            setSubcategories(data);
        } catch (error) {
            console.error('Error fetching subcategories:', error);
        } finally {
            setLoading(false);
        }
    }, [user, session]);

    useEffect(() => {
        fetchSubcategories();
    }, [fetchSubcategories]);

    return { subcategories, fetchSubcategories, loading };
}