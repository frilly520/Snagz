/**
 * Build-time deal snapshot generator.
 *
 * WHY: every fresh Vercel serverless instance starts with only the seed +
 * ecosystem deals in memory (~34 deals in /api/deals, 26 dated CVS deals
 * on /deals/cvs). Live ingestion fills the rest (~642 deals, 107 CVS) but
 * only after the first request — and only if that first ingestion wins its
 * race (the SEO path caps it at 8s) or doesn't fail transiently. So the
 * counts a visitor sees depend on whether the instance has warmed up yet.
 *
 * WHAT: this script runs the same 9 free collectors once, at build time
 * (Vercel `npm run build`, before the esbuild step), and writes ONLY the
 * collector-ingested deals/coupons to data/deals-snapshot.json. The server
 * bundles that file and loads it synchronously at cold start, so the very
 * first request already serves full counts. Live ingestion still refreshes
 * in the background (see FeedManager.ensureFreshData) — the snapshot is a
 * baseline, not a replacement.
 *
 * SAFETY:
 * - Never fails the build: any error keeps the existing snapshot (or an
 *   empty one on a first run) and exits 0.
 * - Health guard: if the run discovered too few deals, the old snapshot is
 *   kept ONLY while its records are still live under the shared TTL rule.
 *   A stale baseline is never preserved as if fresh: if the old records
 *   are dead/TTL-expired, the honest thin snapshot is written instead.
 * - Records are filtered/sanitized with the shared honesty rule before
 *   writing; counts are live-at-generation counts; observed timestamps
 *   are preserved exactly (RSS pubDate / API fetch), never re-stamped.
 * - No invented data: the snapshot stores exactly what the collectors
 *   returned (real expiry dates or none). Deals whose real expiry has
 *   passed are dropped when the snapshot is loaded, never re-dated.
 * - Seed/ecosystem deals are NOT in the snapshot (they come from code at
 *   runtime), so a seed removed from code can never be resurrected by an
 *   old snapshot. The diff is computed against the pre-ingestion db, with
 *   the snapshot load disabled in this process (SNAGZ_NO_SNAPSHOT=1) so
 *   the old snapshot can't leak into the diff.
 */

import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const SNAPSHOT_PATH = path.resolve(process.cwd(), 'data/deals-snapshot.json');
const MIN_HEALTHY_DEALS = 100;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type SnapshotFile = {
  generatedAt: string | null;
  generator: string;
  counts: { deals: number; promoCodes: number };
  deals: unknown[];
  promoCodes: unknown[];
};

function emptySnapshot(): SnapshotFile {
  return {
    generatedAt: null,
    generator: 'scripts/generate-deals-snapshot.ts',
    counts: { deals: 0, promoCodes: 0 },
    deals: [],
    promoCodes: [],
  };
}

async function main(): Promise<void> {
  try {
    // The snapshot file must exist before db.ts is imported — db.ts
    // statically imports it (esbuild inlines JSON), and a missing file
    // would break the import. Create an empty one on a first run.
    if (!existsSync(SNAPSHOT_PATH)) {
      writeFileSync(SNAPSHOT_PATH, JSON.stringify(emptySnapshot()));
    }

    // Load the db WITHOUT the old snapshot, so the before/after diff below
    // isolates exactly what this run's ingestion collected.
    process.env.SNAGZ_NO_SNAPSHOT = '1';
    const { db } = await import('../server/db');
    const { feedManager } = await import('../server/collectors/feedManager');
    const { sanitizeDeals, sanitizePromoCodes } = await import('../src/utils/dealHonesty');

    // initDeals() runs async in the db constructor; wait until the deal
    // count stops changing so the diff is stable.
    let last = -1;
    let stableFor = 0;
    for (let i = 0; i < 30; i++) {
      const n = (db.deals as unknown[]).length;
      if (n === last) {
        stableFor += 500;
        if (stableFor >= 2000) break;
      } else {
        last = n;
        stableFor = 0;
      }
      await sleep(500);
    }

    const beforeDealIds = new Set<string>(
      (db.deals as { id: string }[]).map((d) => d.id).filter(Boolean),
    );
    const couponKey = (c: { code: string; storeSlug?: string; storeName?: string }) =>
      `${String(c.code).toUpperCase()}|${String(c.storeSlug || c.storeName || '').toLowerCase()}`;
    const beforeCouponKeys = new Set<string>(
      (db.promoCodes as { code: string; storeSlug?: string; storeName?: string }[]).map(couponKey),
    );

    const summary = await feedManager.runIngestion();

    // Live-at-generation only: dead/dateless-past-TTL records are dropped
    // before writing, scores/FREE/affiliate sanitized, observed preserved.
    const deals = sanitizeDeals(
      (db.deals as { id: string }[]).filter((d) => d && d.id && !beforeDealIds.has(d.id)) as any[],
    );
    const promoCodes = sanitizePromoCodes(
      (db.promoCodes as { code: string; storeSlug?: string; storeName?: string }[]).filter(
        (c) => c && c.code && !beforeCouponKeys.has(couponKey(c)),
      ) as any[],
    );

    console.log(
      `[snapshot] ingestion: discovered=${summary.dealsDiscovered} created=${summary.dealsCreated} ` +
        `newCollectorDeals=${deals.length} newCoupons=${promoCodes.length}`,
    );

    if (summary.dealsDiscovered < MIN_HEALTHY_DEALS || deals.length < MIN_HEALTHY_DEALS) {
      // Keep the old baseline only if it is still honestly live. If its
      // records are dead/TTL-expired, write the thin honest snapshot —
      // stale records must not ride along looking fresh.
      let oldLive = 0;
      try {
        const existing = JSON.parse(readFileSync(SNAPSHOT_PATH, 'utf8'));
        oldLive = sanitizeDeals(Array.isArray(existing?.deals) ? existing.deals : []).length;
      } catch { /* unreadable = not live */ }
      if (oldLive >= MIN_HEALTHY_DEALS) {
        console.warn(
          `[snapshot] Ingestion too thin (discovered=${summary.dealsDiscovered}, new=${deals.length}); ` +
            `keeping existing snapshot (${oldLive} records still live).`,
        );
        return;
      }
      console.warn(
        `[snapshot] Ingestion thin and old snapshot stale (${oldLive} live); writing honest thin snapshot (${deals.length} deals).`,
      );
    }

    // Flipp guard: Flipp is the largest source (400+ weekly-ad deals). A
    // build where Flipp transiently failed still clears the 100-deal floor
    // on the other feeds and would silently ship a baseline with no
    // weekly-ad deals (happened Dec 10, 2026). If the new run has zero
    // Flipp deals but the existing snapshot has them, keep the existing.
    const flippCount = (list: unknown[]) =>
      list.filter(
        (d: any) => d?.verification?.source === 'Flipp Weekly Ads',
      ).length;
    if (flippCount(deals) === 0) {
      try {
        const existing = JSON.parse(readFileSync(SNAPSHOT_PATH, 'utf8'));
        if (Array.isArray(existing?.deals) && flippCount(sanitizeDeals(existing.deals)) > 0) {
          console.warn(
            '[snapshot] New run has 0 Flipp deals but the existing snapshot has them; ' +
              'keeping the existing snapshot.',
          );
          return;
        }
      } catch {
        // Unreadable existing snapshot — fall through and write the new one.
      }
    }

    const payload: SnapshotFile = {
      generatedAt: new Date().toISOString(),
      generator: 'scripts/generate-deals-snapshot.ts',
      counts: { deals: deals.length, promoCodes: promoCodes.length },
      deals: deals as unknown[],
      promoCodes: promoCodes as unknown[],
    };
    writeFileSync(SNAPSHOT_PATH, JSON.stringify(payload));
    console.log(
      `[snapshot] Wrote ${SNAPSHOT_PATH} (${deals.length} deals, ${promoCodes.length} coupons)`,
    );
  } catch (err: unknown) {
    // Never fail the build because the feeds are down.
    console.warn(
      '[snapshot] Generation failed, keeping the existing snapshot:',
      (err as Error)?.message || err,
    );
  }
}

void main();
