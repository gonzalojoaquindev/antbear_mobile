import { useCallback, useEffect, useState } from 'react';

import { CategoriesRepository } from '@/src/repositories/CategoriesRepository';

export function useLocalCategories() {

    const [categories, setCategories] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const loadCategories = useCallback(async () => {

        try {
            const rows = await CategoriesRepository.getAll();
            setCategories(rows as any[]);

        } catch (err) {
            console.error('Error loading categories', err);
        } finally {
            setLoading(false);
        }

    }, []);

    useEffect(() => {
        loadCategories();
    }, [loadCategories]);

    return {
        categories: categories,
        loading,
        reload: loadCategories
    };
}