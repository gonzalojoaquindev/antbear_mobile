// syncSubcategories.ts

import { syncEntity } from './sync/syncEntity';
import { SubcategoriesRepository } from '@/src/repositories/SubcategoriesRepository';

export async function syncSubcategories() {
    return syncEntity({
        endpoint: 'subcategories',
        repository: SubcategoriesRepository,
    });

}