/**
 * The single "dead deal" rule for all of Snagz (user rule, Dec 10, 2026:
 * "If deals are actually dead, they must be pulled always").
 *
 * Implementation lives in src/utils/dealHonesty.ts so the client fallback
 * applies the identical rule. A deal is dead when:
 * - expiration.isExpired is flagged, or verification.status is
 *   EXPIRED/INVALID, or
 * - it carries a real expirationDate that has passed (date-only expiries
 *   are good through that calendar day), or
 * - it is dateless and older than its source TTL since its real observed
 *   timestamp — dateless deals expire instead of living forever, and a
 *   dateless deal with no observed timestamp is dead on arrival.
 *
 * Every surface that can serve a deal must apply this: API list/detail,
 * store pages, compare, best-deal, SEO pages, sitemap, ZIG, snapshot,
 * client fallback. Dead deals are also physically purged from the
 * in-memory db (db.purgeDeadDeals).
 */
import { isDeadDealHonest, isDeadPromoCodeHonest } from '../src/utils/dealHonesty';

export function isDeadDeal(d: any, now: number = Date.now()): boolean {
  return isDeadDealHonest(d, now);
}

export function isDeadPromoCode(c: any, now: number = Date.now()): boolean {
  return isDeadPromoCodeHonest(c, now);
}
