
import { initDB } from '@/src/database/db';
import { initialSync } from '@/src/services/bootstrap/initialSync';

export async function bootstrapApp(session: string | null) {
    try {

        console.log('🚀 Bootstrap iniciado...');

        // 1. Inicializar base de datos SIEMPRE primero
        await initDB();
        console.log('✅ SQLite lista');

        // 2. Validar sesión
        if (!session) {
            console.log('⛔ No hay sesión, saltando sync');
            return { synced: false };
        }

        // 3. Sync offline (solo si hay token)
        await initialSync(session);

        console.log('✅ Bootstrap completo');

        return { synced: true };
    } catch (err) {
        console.error('❌ Error en bootstrap', err);
        throw err;
    }
}