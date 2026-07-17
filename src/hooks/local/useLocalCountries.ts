import { useCallback, useEffect, useState } from 'react';

import { CountriesRepository } from '@/src/repositories/CountriesRepository';



export function useCountriesRepository() {

    const [countries, setCountries] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const loadCountries = useCallback(async () => {

        try {
            const rows = await CountriesRepository.getAll();
            setCountries(rows as any[]);

        } catch (err) {
            console.error('Error loading countries', err);
        } finally {
            setLoading(false);
        }

    }, []);

    useEffect(() => {
        loadCountries();
    }, [loadCountries]);

    return {
        countries,
        loading,
        reload: loadCountries
    };
}