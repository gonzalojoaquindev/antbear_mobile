import { CountriesRepository } from '@/src/repositories/CountriesRepository';
import { syncCountries } from '@/src/services/sync/syncCountries';

export async function initializeMasterData() {
    try {
        const countries = await CountriesRepository.getAll();

        if (countries.length === 0) {
            console.log('Countries vacio, sincronizando...');
            await syncCountries();
        } else {
            console.log(`Countries cargado (${countries.length} registros)`);
        }
    } catch (error) {
        console.error('Error inicializando countries:', error);
    }
}
