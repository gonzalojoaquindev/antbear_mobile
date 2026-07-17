import { useCallback, useEffect, useState } from 'react';

import { SystemTypesRepository } from '@/src/repositories/SystemTypesRepository';

export function useLocalSystemTypes() {

    const [systemTypes, setSystemTypes] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const loadSystemTypes = useCallback(async () => {

        try {
            const rows = await SystemTypesRepository.getAll();
            setSystemTypes(rows as any[]);

        } catch (err) {
            console.error('Error loading system types', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadSystemTypes();
    }, [loadSystemTypes]);

    return {
        systemTypes,
        loading,
        reload: loadSystemTypes
    };
}