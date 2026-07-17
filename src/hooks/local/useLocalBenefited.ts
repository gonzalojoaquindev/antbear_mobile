import { useCallback, useEffect, useState } from 'react';

import { useAuth } from '@/src/context/AuthContext';
import { BenefitedRepository } from '@/src/repositories/BenefitedRepository';

export function useLocalBenefited() {

    const { user } = useAuth();
    const [benefited, setBenefited] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const loadBenefited = useCallback(async () => {

        try {
            if (!user?.id) {
                console.log('No hay usuario logueado, no se puede cargar beneficiados');
                setBenefited([]);
                return;
            }


            const rows = await BenefitedRepository.getAll(user.id);
            setBenefited(rows as any[]);

        } catch (err) {
            console.error('Error loading benefited', err);
        } finally {
            setLoading(false);
        }
    }, [user?.id]);

    useEffect(() => {
        loadBenefited();
    }, [loadBenefited]);

    return {
        benefited,
        loading,
        reload: loadBenefited
    };
}