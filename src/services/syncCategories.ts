// syncCategories.ts

import { syncEntity } from './sync/syncEntity';

import { CategoriesRepository } from '@/src/repositories/CategoriesRepository';

export async function syncCategories() {
    console.log('🔄 Sincronizando categorías...');
    return syncEntity({
        endpoint: 'categories',
        repository: CategoriesRepository,
    });

}