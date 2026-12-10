/**
 * The single "dead deal" rule for all of Snagz (user rule, Dec 10, 2026:
 * "If deals are actually dead, they must be pulled always").
 *
 * A deal is dead when any of these hold:
 * - expiration.isExpired is flagged, or
 * - verification.status is 'EXPIRED', or
 * - it carries a real expirationDate that has passed. The flag alone is
 *   not enough: seed deals hardcode isExpired: false with past dates
 *   (e.g. the Sept 5, 2026 CVS seeds), so date must be checked directly.
 *
 * Dateless deals (no expirationDate on file) are NOT provably dead and
 * are kept — there is no evidence they ended.
 *
 * Every surface that can serve a deal must apply this: API list/detail,
 * store pages, compare, best-deal, SEO pages, sitemap, ZIG. Dead deals
 * are also physically purged from the in-memory db (db.purgeDeadDeals)
 * so nothing downstream can serve them even if a surface forgets.
 */

export function isDeadDeal(d: any, now: number = Date.now()): boolean {
  if (!d || !d.id) return false;
  if (d.expiration?.isExpired) return true;
  if (d.verification?.status === 'EXPIRED') return true;
  const raw = d.expiration?.expirationDate;
  if (raw) {
    const t = new Date(raw).getTime();
    if (!isNaN(t) && t <= now) return true;
  }
  return false;
}

export function isDeadPromoCode(c: any, now: number = Date.now()): boolean {
  if (!c || !c.code) return false;
  if (c.verificationStatus === 'EXPIRED') return true;
  if (c.expirationDate) {
    const t = new Date(c.expirationDate).getTime();
    if (!isNaN(t) && t <= now) return true;
  }
  return false;
}
