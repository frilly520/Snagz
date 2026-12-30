import { query } from '../dbClient';
import { db } from '../db';
import { Store } from '../../src/types';
import { sanitizeStore } from '../../src/utils/dealHonesty';

export class StoreRepository {
  /**
   * Find all stores.
   * Returns database retailers/stores if available; otherwise falls back to db.stores.
   */
  async findAll(): Promise<Store[]> {
    try {
      const res = await query('SELECT * FROM retailers ORDER BY name ASC');
      if (res && res.rows.length > 0) {
        const counts = db.getLiveCounts();
        return res.rows.map((r: any) => sanitizeStore({
          id: `store-${r.id}`,
          name: r.name,
          slug: r.id,
          domain: r.domain,
          logo: r.logo_url || '',
          category: 'Retail',
          description: `${r.name} store profile and live deals.`,
          allowsStacking: r.supports_coupons,
          couponCount: 0,
          dealCount: counts.byStoreId[`store-${r.id}`] || 0,
          popularDiscountText: '',
          verifiedScore: null,
          isFollowed: false
        } as any, counts.byStoreId[`store-${r.id}`] || 0) as Store);
      }
    } catch {
      // In-memory fallback
    }

    return db.getLiveStores();
  }

  /**
   * Find a store by slug or ID.
   */
  async findBySlug(slug: string): Promise<Store | null> {
    try {
      const res = await query('SELECT * FROM retailers WHERE id = $1 LIMIT 1', [slug]);
      if (res && res.rows.length > 0) {
        const r = res.rows[0];
        const counts = db.getLiveCounts();
        return sanitizeStore({
          id: `store-${r.id}`,
          name: r.name,
          slug: r.id,
          domain: r.domain,
          logo: r.logo_url || '',
          category: 'Retail',
          description: `${r.name} store profile and live deals.`,
          allowsStacking: r.supports_coupons,
          couponCount: 0,
          dealCount: counts.byStoreId[`store-${r.id}`] || 0,
          popularDiscountText: '',
          verifiedScore: null,
          isFollowed: false
        } as any, counts.byStoreId[`store-${r.id}`] || 0) as Store;
      }
    } catch {
      // In-memory fallback
    }

    const inMem = db.getLiveStores().find(s => s.slug === slug || s.id === slug);
    return inMem || null;
  }
}

export const storeRepository = new StoreRepository();
