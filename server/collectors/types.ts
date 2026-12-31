import { Deal, DealType, FreeClassification, PromoCode, PromoCodeStatus } from '../../src/types';

export interface RawDiscoveredDeal {
  title: string;
  description: string;
  storeName: string;
  storeId?: string;
  storeDomain?: string;
  storeLogo?: string;
  currentPrice: number;
  originalPrice?: number;
  discountDisplay?: string;
  dealType?: DealType;
  category?: string;
  targetUrl: string;
  productImage?: string;
  couponCode?: string;
  freeClassification?: FreeClassification;
  checkoutToday?: number;
  earnBack?: number;
  earnProvider?: string;
  netCost?: number;
  freeRequirementNote?: string;
  source: string;
  sourceUrl: string;
  /** When the source published/observed it (RSS pubDate / API fetch).
   * '' = unknown; dateless deals then expire by TTL instead of living. */
  dateCollected: string;
  observedAt?: string;
  expirationDate?: string | null;
  isExpired?: boolean;
  verificationStatus: 'COMMUNITY_REPORTED' | 'SOURCE_VERIFIED' | 'UNVERIFIED';
  tags?: string[];
}

export interface RawDiscoveredCoupon {
  storeName: string;
  storeSlug: string;
  storeLogo?: string;
  storeUrl?: string;
  code: string;
  discount: string;
  discountType: 'PERCENT_OFF' | 'DOLLAR_OFF' | 'FREE_SHIPPING' | 'NEW_CUSTOMER' | 'CLEARANCE';
  discountValue?: number;
  minPurchase?: number;
  description: string;
  source: string;
  sourceUrl: string;
  dateCollected: string;
  observedAt?: string;
  expirationDate?: string | null;
  verificationStatus: 'UNVERIFIED'; // Never label as verified unless tested at checkout
}

export interface CollectorResult {
  collectorName: string;
  deals: RawDiscoveredDeal[];
  coupons: RawDiscoveredCoupon[];
  fetchedAt: string;
  error?: string;
}

export interface IngestionRunSummary {
  runId: string;
  timestamp: string;
  dealsDiscovered: number;
  dealsUpdated: number;
  dealsCreated: number;
  couponsDiscovered: number;
  couponsCreated: number;
  couponsUpdated: number;
  expiredCleaned: number;
  duplicatesSkipped: number;
  durationMs: number;
  sources: { name: string; deals: number; coupons: number; error?: string }[];
}
