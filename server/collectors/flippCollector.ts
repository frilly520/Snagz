import { CollectorResult, RawDiscoveredDeal } from './types';
import { retailerSearchUrl } from './matchupParser';

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

// Flipp (backflipp.wishabi.com) syndicates retailers' own weekly ads as public JSON.
// No API key, no signup. This collector reads SALE PRICES ONLY — Flipp publishes no
// coupon values and no ExtraBucks/Register Rewards stacks, so none are invented here.
// Every deal this collector emits is labelled "stack unverified" in its description
// and tags; a coupon/ECB stack is only real once a matchup source (Southern Savers,
// Krazy Coupon Lady) or a human pass confirms it.
const FLIPP_BASE = 'https://backflipp.wishabi.com';
const LOCALE = 'en-us';
const POSTAL_CODE = '50021'; // Ankeny, IA — the user's store area
// 30s per attempt: Vercel cold starts + 5 parallel multi-hundred-KB flyer
// fetches routinely exceed the old 15s budget, and the timeout fired as
// "This operation was aborted" with zero deals (Dec 6 outage).
const REQUEST_TIMEOUT_MS = 30000;
const FETCH_MAX_ATTEMPTS = 3;
const FETCH_RETRY_DELAYS_MS = [1000, 2000];
const MAX_ITEMS_PER_MERCHANT = 120;

// Flipp's endpoints are public but undocumented and unsupported — they can change,
// throttle (429) or geofence without notice. Cache aggressively (6h) and never hammer:
// the daily cron + the 30-min stale check in feedManager would otherwise re-hit
// Flipp on every ingestion run.
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
let cachedResult: CollectorResult | null = null;
let cachedAt = 0;

interface TargetMerchant {
  merchant: string; // Flipp `merchant` field, matched case-insensitively
  id: string;
  name: string;
  domain: string;
  logo: string;
  // Where a deal click lands: the retailer's own weekly-ad / deals page.
  // NEVER the backflipp.wishabi.com flyer URL — that is a raw JSON API
  // endpoint, and clicking it dumped JSON instead of opening the store
  // site (user-reported Dec 10, 2026, Dollar General). URLs verified
  // live Dec 10, 2026 (CVS bot-walls curl with 403; cvs.com/weeklyad is
  // its canonical weekly-ad page for real browsers).
  weeklyAdUrl: string;
}

const TARGET_MERCHANTS: TargetMerchant[] = [
  {
    merchant: 'CVS Pharmacy',
    id: 'store-cvs',
    name: 'CVS Pharmacy',
    domain: 'cvs.com',
    logo: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=120&h=120&q=80',
    weeklyAdUrl: 'https://www.cvs.com/weeklyad'
  },
  {
    merchant: 'Walgreens',
    id: 'store-walgreens',
    name: 'Walgreens',
    domain: 'walgreens.com',
    logo: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=120&h=120&q=80',
    weeklyAdUrl: 'https://www.walgreens.com/offers/offers.jsp'
  },
  {
    merchant: 'Dollar General',
    id: 'store-dollargeneral',
    name: 'Dollar General',
    domain: 'dollargeneral.com',
    logo: 'https://images.unsplash.com/photo-1534452203293-494d7ddbf7e0?auto=format&fit=crop&w=120&h=120&q=80',
    weeklyAdUrl: 'https://www.dollargeneral.com/deals/coupons'
  },
  {
    merchant: 'Walmart',
    id: 'store-walmart',
    name: 'Walmart',
    domain: 'walmart.com',
    logo: 'https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&w=120&h=120&q=80',
    weeklyAdUrl: 'https://www.walmart.com/deals'
  },
  {
    merchant: 'Target',
    id: 'store-target',
    name: 'Target',
    domain: 'target.com',
    logo: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=120&h=120&q=80',
    weeklyAdUrl: 'https://www.target.com/weekly-ad'
  },
  // Every other merchant Flipp serves for ZIP 50021 (verified live
  // Dec 31, 2026: 20 merchants incl. these; Walmart had no flyer that day).
  { merchant: 'Hy-Vee', id: 'store-hyvee', name: 'Hy-Vee', domain: 'hy-vee.com', logo: '', weeklyAdUrl: 'https://www.hy-vee.com/deals' },
  { merchant: 'ALDI', id: 'store-aldi', name: 'ALDI', domain: 'aldi.us', logo: '', weeklyAdUrl: 'https://www.aldi.us/en/weekly-specials/' },
  { merchant: 'Family Dollar', id: 'store-familydollar', name: 'Family Dollar', domain: 'familydollar.com', logo: '', weeklyAdUrl: 'https://www.familydollar.com/deals' },
  { merchant: 'Menards', id: 'store-menards', name: 'Menards', domain: 'menards.com', logo: '', weeklyAdUrl: 'https://www.menards.com/main/weekly-ad.html' },
  { merchant: 'Home Depot', id: 'store-homedepot', name: 'The Home Depot', domain: 'homedepot.com', logo: '', weeklyAdUrl: 'https://www.homedepot.com/c/Savings_Center' },
  { merchant: "Lowe's", id: 'store-lowes', name: "Lowe's", domain: 'lowes.com', logo: '', weeklyAdUrl: 'https://www.lowes.com/l/savings' },
  { merchant: 'JCPenney', id: 'store-jcpenney', name: 'JCPenney', domain: 'jcpenney.com', logo: '', weeklyAdUrl: 'https://www.jcpenney.com/g/sale' },
  { merchant: 'Hobby Lobby', id: 'store-hobbylobby', name: 'Hobby Lobby', domain: 'hobbylobby.com', logo: '', weeklyAdUrl: 'https://www.hobbylobby.com/Weekly-Ad' },
  { merchant: 'Fareway', id: 'store-fareway', name: 'Fareway', domain: 'fareway.com', logo: '', weeklyAdUrl: 'https://www.fareway.com/weekly-ad' },
  { merchant: 'Fresh Thyme Market', id: 'store-freshthyme', name: 'Fresh Thyme Market', domain: 'freshthyme.com', logo: '', weeklyAdUrl: 'https://www.freshthyme.com/weekly-ad' },
  { merchant: 'Michaels USA', id: 'store-michaels', name: 'Michaels', domain: 'michaels.com', logo: '', weeklyAdUrl: 'https://www.michaels.com/coupons' },
  { merchant: 'Ace Hardware', id: 'store-ace', name: 'Ace Hardware', domain: 'acehardware.com', logo: '', weeklyAdUrl: 'https://www.acehardware.com/deals' },
  { merchant: 'Fleet Farm', id: 'store-fleetfarm', name: 'Fleet Farm', domain: 'fleetfarm.com', logo: '', weeklyAdUrl: 'https://www.fleetfarm.com/weekly-ad' },
  { merchant: 'Bomgaars', id: 'store-bomgaars', name: 'Bomgaars', domain: 'bomgaars.com', logo: '', weeklyAdUrl: 'https://www.bomgaars.com/weekly-ad' },
  { merchant: "Dunham's Sports", id: 'store-dunhams', name: "Dunham's Sports", domain: 'dunhamssports.com', logo: '', weeklyAdUrl: 'https://www.dunhamssports.com/weekly-ad' },
  { merchant: 'Health Mart Pharmacy', id: 'store-healthmart', name: 'Health Mart Pharmacy', domain: 'healthmart.com', logo: '', weeklyAdUrl: 'https://www.healthmart.com/weekly-ad' }
];

/**
 * The retailers' weekly-ad/deals landing pages every Flipp deal links to.
 * These URLs are shared by hundreds of deals, so they are NOT deal
 * identity — ingestion dedupe must not treat URL equality on them as a
 * duplicate (that collapsed each store's whole ad to one deal).
 */
export const FLIPP_LANDING_URLS = new Set(TARGET_MERCHANTS.map((m) => m.weeklyAdUrl));

interface FlippFlyer {
  id: number;
  name: string;
  merchant: string;
  merchant_id: number;
  valid_from: string;
  valid_to: string;
}

interface FlippItem {
  id: number;
  name: string;
  brand?: string | null;
  price?: string | null;
  discount?: string | null;
  valid_from?: string | null;
  valid_to?: string | null;
  cutout_image_url?: string | null;
}

function isRetryableFetchError(err: any): boolean {
  // AbortError (timeout), network failures, 429 throttling and 5xx: worth
  // another try. Other 4xx (bad URL, bad params) will fail the same way.
  const msg = String(err?.message || err);
  if (err?.name === 'AbortError' || /abort|fetch failed|network|ECONN|ETIMEDOUT|ENOTFOUND|socket hang up/i.test(msg)) return true;
  const m = msg.match(/HTTP (\d{3})/);
  if (m) {
    const status = Number(m[1]);
    return status === 429 || status >= 500;
  }
  return false;
}

async function fetchJson(url: string): Promise<any> {
  let lastErr: any;
  for (let attempt = 1; attempt <= FETCH_MAX_ATTEMPTS; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'application/json'
        },
        signal: controller.signal
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} from ${url}`);
      }
      return await response.json();
    } catch (err: any) {
      lastErr = err;
      if (attempt < FETCH_MAX_ATTEMPTS && isRetryableFetchError(err)) {
        console.warn(`[FlippCollector] Fetch attempt ${attempt} failed (${err?.message || err}), retrying ${url}`);
        await new Promise((r) => setTimeout(r, FETCH_RETRY_DELAYS_MS[attempt - 1] ?? 2000));
        continue;
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr;
}

function fmtDate(iso: string | null | undefined): string {
  // Format the calendar date as printed on the flyer (YYYY-MM-DD), NOT via
  // Date.toLocaleDateString: the flyer times carry a -05:00 offset, and a server
  // running in UTC would otherwise display the previous day.
  if (!iso) return '';
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
}

export async function fetchFlippWeeklyAds(): Promise<CollectorResult> {
  const result: CollectorResult = {
    collectorName: 'Flipp Weekly Ads',
    deals: [],
    coupons: [],
    fetchedAt: new Date().toISOString()
  };

  // 6-hour in-memory cache: flyers change weekly, no reason to re-fetch per run.
  if (cachedResult && Date.now() - cachedAt < CACHE_TTL_MS) {
    console.log('[FlippCollector] Serving cached weekly-ad results');
    return cachedResult;
  }

  const now = Date.now();

  try {
    // 1. Flyer list for the user's ZIP — pick the current weekly ad per merchant.
    // A merchant can have several live flyers (e.g. Walgreens weekly + a monthly book);
    // take the one whose window ends soonest, i.e. the weekly ad, not the monthly book.
    const listData = await fetchJson(
      `${FLIPP_BASE}/flipp/flyers?locale=${LOCALE}&postal_code=${POSTAL_CODE}`
    );
    const flyers: FlippFlyer[] = Array.isArray(listData?.flyers) ? listData.flyers : [];
    if (flyers.length === 0) {
      result.error = 'Flipp returned no flyers for this ZIP';
      return result;
    }

    const chosen: { merchant: TargetMerchant; flyer: FlippFlyer }[] = [];
    for (const target of TARGET_MERCHANTS) {
      const matches = flyers.filter(
        f =>
          f.merchant &&
          f.merchant.toLowerCase() === target.merchant.toLowerCase() &&
          f.valid_to &&
          new Date(f.valid_to).getTime() >= now
      );
      if (matches.length === 0) {
        console.warn(`[FlippCollector] No current flyer for ${target.name}`);
        continue;
      }
      matches.sort((a, b) => new Date(a.valid_to).getTime() - new Date(b.valid_to).getTime());
      chosen.push({ merchant: target, flyer: matches[0] });
    }

    // 2. Flyer details in parallel — each returns { items: [...] }.
    const details = await Promise.allSettled(
      chosen.map(async ({ merchant, flyer }) => {
        const data = await fetchJson(
          `${FLIPP_BASE}/flipp/flyers/${flyer.id}?locale=${LOCALE}&postal_code=${POSTAL_CODE}`
        );
        return { merchant, flyer, items: Array.isArray(data?.items) ? (data.items as FlippItem[]) : [] };
      })
    );

    // 3. Map priced items to RawDiscoveredDeal. Unpriced items are section headers
    // or multi-product listings whose price lives only in the clipping image — skip
    // them rather than guessing a price. Never invent an originalPrice or a stack.
    for (const settled of details) {
      if (settled.status === 'rejected') {
        console.warn('[FlippCollector] Flyer detail failed:', settled.reason?.message || settled.reason);
        result.error = settled.reason?.message || 'Flipp flyer detail failed';
        continue;
      }
      const { merchant, flyer, items } = settled.value;
      const validFrom = fmtDate(flyer.valid_from);
      const validTo = fmtDate(flyer.valid_to);

      let added = 0;
      for (const item of items) {
        if (added >= MAX_ITEMS_PER_MERCHANT) break;
        const price = item.price ? parseFloat(item.price) : NaN;
        if (!item.name || !isFinite(price) || price <= 0) continue;
        // Flipp's price field sometimes carries the coupon/savings amount
        // ($0.50/$0.75/$1.00) instead of the sale price — an 11 lb bag of
        // cat food or 48-count pads at $0.50 is a parse error, not a deal
        // (verified against the live DG flyer Dec 31, 2026). Drop
        // implausibly-low prices on large-size/count items.
        if (price <= 1 && /\b([0-9]{2,})\s*(ct|count|pk|pack|oz|lb|lbs|fl oz|rolls?|sheets?)\b/i.test(item.name)) {
          const size = parseFloat((item.name.match(/\b([0-9]{2,})\s*(ct|count|pk|pack|oz|lb|lbs|fl oz|rolls?|sheets?)\b/i) || [])[1] || '0');
          if (size >= 12) continue;
        }
        if (price <= 0.75 && /\b(cat food|dog food|detergent|tide|diapers?|paper towels?|toilet paper)\b/i.test(item.name)) continue;

        const name = item.name.trim();
        const expirationDate = item.valid_to || flyer.valid_to;
        // Link rule: click lands on the retailer's product search for
        // this item (actual product), falling back to the weekly-ad page.
        // Never the backflipp JSON API.
        const itemUrl = retailerSearchUrl(merchant.domain, name) || merchant.weeklyAdUrl;
        const discountText = item.discount ? ` ${item.discount}` : '';

        const deal: RawDiscoveredDeal = {
          title: `${name} — ${merchant.name} Weekly Ad`,
          description:
            `Weekly-ad sale price at ${merchant.name} (${validFrom} – ${validTo}). ` +
            `Coupon / ExtraBucks / rewards stack NOT verified — check the store app and the weekly ad before you go.`,
          storeName: merchant.name,
          storeId: merchant.id,
          storeDomain: merchant.domain,
          storeLogo: merchant.logo,
          currentPrice: Number(price.toFixed(2)),
          // No originalPrice: Flipp flyer items carry no MSRP. Never fabricate one.
          discountDisplay: `$${price.toFixed(2)}${discountText}`,
          dealType: 'sale',
          category: 'Weekly Ad',
          targetUrl: itemUrl,
          productImage: item.cutout_image_url || merchant.logo,
          freeClassification: 'NOT_FREE',
          source: 'Flipp Weekly Ads',
          sourceUrl: itemUrl,
          dateCollected: new Date().toISOString(), // API fetch = real observation
        observedAt: new Date().toISOString(),
          expirationDate,
          isExpired: expirationDate ? new Date(expirationDate).getTime() < now : false,
          // The SALE PRICE is the retailer's own published ad price, syndicated by
          // Flipp — that much is source-verified. The stack is explicitly not.
          verificationStatus: 'SOURCE_VERIFIED',
          tags: [merchant.name, 'Weekly Ad', 'Flipp', 'Stack Unverified']
        };
        result.deals.push(deal);
        added++;
      }
      console.log(`[FlippCollector] ${merchant.name}: ${added} priced items from flyer ${flyer.id} (${validFrom} – ${validTo})`);
    }
  } catch (err: any) {
    console.warn('[FlippCollector] Error fetching Flipp weekly ads:', err?.message || err);
    result.error = err?.message || String(err);
  }

  // Only cache a successful haul. An aborted/empty run must NOT be cached:
  // the old code cached errors for 6h, so one transient abort (Dec 6) kept
  // Flipp at zero deals for hours — the trigger served the cached error
  // instantly instead of retrying. Errors retry on the next ingestion run.
  if (!result.error && result.deals.length > 0) {
    cachedResult = result;
    cachedAt = Date.now();
  }
  return result;
}
