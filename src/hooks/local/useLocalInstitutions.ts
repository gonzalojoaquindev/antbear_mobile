import { useCallback, useEffect, useState } from 'react';

import { InstitutionsRepository } from '@/src/repositories/InstitutionsRepository';

export function useLocalInstitutions() {

    const [institutions, setInstitutions] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const loadInstitutions = useCallback(async () => {

        try {

            const rows = await InstitutionsRepository.getAll();

            setInstitutions(rows as any[]);

        } catch (err) {

            console.error('Error loading institutions', err);

        } finally {

            setLoading(false);

        }

    }, []);

    useEffect(() => {
        loadInstitutions();
    }, [loadInstitutions]);

    return {
        institutions,
        loading,
        reload: loadInstitutions
    };
}