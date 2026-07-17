import { useCallback, useEffect, useState } from 'react';

import { SubcategoriesRepository } from '@/src/repositories/SubcategoriesRepository';

export function useLocalSubcategories() {

    const [subcategories, setSubcategories] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const loadSubcategories = useCallback(async () => {

        try {
            const rows = await SubcategoriesRepository.getAll();
            setSubcategories(rows as any[]);
        } catch (err) {
            console.error('Error loading Subcategories', err);
        } finally {
            setLoading(false);
        }
    }, []);
    useEffect(() => {
        loadSubcategories();
    }, [loadSubcategories]);

    return {
        subcategories: subcategories,
        loading,
        reload: loadSubcategories
    };
}