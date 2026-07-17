import { useCallback, useEffect, useState } from 'react';

import { CurrenciesRepository } from '@/src/repositories/CurrenciesRepository';





export function useLocalCurrencies() {

    const [currencies, setCurrencies] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const loadCurrencies = useCallback(async () => {

        try {
            const rows = await CurrenciesRepository.getAll();
            setCurrencies(rows as any[]);

        } catch (err) {
            console.error('Error loading currencies', err);
        } finally {
            setLoading(false);
        }

    }, []);

    useEffect(() => {
        loadCurrencies();
    }, [loadCurrencies]);

    return {
        currencies,
        loading,
        reload: loadCurrencies
    };
}