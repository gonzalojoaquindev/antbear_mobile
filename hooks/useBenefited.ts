import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../config/apiConfig';

export function useBenefited() {
    const { user, session } = useAuth();
    const [benefited, setBenefited] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchBenefited = useCallback(async () => {
        if (!user || !session) return;

        try {
            const response = await fetch(`${API_URL}/benefited`, {
                headers: {
                    'Authorization': `Bearer ${session}`,
                },
            });

            if (!response.ok) {
                console.error('Error fetching benefited:', response.statusText);
                return;
            }

            const data = await response.json();
            setBenefited(data);
        } catch (error) {
            console.error('Error fetching benefited:', error);
        } finally {
            setLoading(false);
        }
    }, [user, session]);

    useEffect(() => {
        fetchBenefited();
    }, [fetchBenefited]);

    return { benefited, loading, fetchBenefited };
}
