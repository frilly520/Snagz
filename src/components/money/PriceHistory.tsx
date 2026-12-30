import React, { useEffect, useMemo, useState } from 'react';
import { TrendingDown } from 'lucide-react';
import { Deal, SupportedCurrency } from '../../types';
import { getDisplayNetPrice, hasLiveExpiry } from '../../utils/seo';
import { MONEY_STORAGE_KEYS, readJson, writeJson } from './config';

export interface ObservedPoint {
  date: string; // ISO date
  price: number;
  retailer: string;
  /** Where this point came from — always shown, never implied. */
  source: string;
}

type ObservationStore = Record<string, ObservedPoint[]>;

/**
 * Points already on the deal are shown ONLY when they carry provenance
 * (a `source` field). Seed priceAnalysis.history entries have no source
 * and cannot be verified as real observations, so they are deliberately
 * NOT displayed as history — that would be fabricating a track record.
 */
export function provenancePoints(deal: Deal): ObservedPoint[] {
  const history = deal.priceAnalysis?.history ?? [];
  const points: ObservedPoint[] = [];
  for (const h of history as Array<any>) {
    if (
      h &&
      typeof h.source === 'string' &&
      h.source.trim() &&
      typeof h.price === 'number' &&
      Number.isFinite(h.price) &&
      typeof h.date === 'string' &&
      !Number.isNaN(new Date(h.date).getTime())
    ) {
      points.push({
        date: h.date,
        price: h.price,
        retailer: typeof h.retailer === 'string' ? h.retailer : deal.storeName,
        source: h.source,
      });
    }
  }
  return points;
}

function loadLocalObservations(dealId: string): ObservedPoint[] {
  const store = readJson<ObservationStore>(MONEY_STORAGE_KEYS.priceObservations, {});
  const list = store[dealId];
  return Array.isArray(list) ? list : [];
}

/**
 * Record today's displayed true-net price as an observation made by this
 * device. Real, dated, and labeled as such — history builds honestly
 * over repeat visits instead of being invented up front.
 */
function recordLocalObservation(deal: Deal): ObservedPoint[] {
  const net = deal.savingsRecipe?.trueNetCost ?? getDisplayNetPrice(deal);
  if (net === undefined || !Number.isFinite(net) || !hasLiveExpiry(deal)) {
    return loadLocalObservations(deal.id);
  }
  const today = new Date().toISOString().slice(0, 10);
  const store = readJson<ObservationStore>(MONEY_STORAGE_KEYS.priceObservations, {});
  const list = Array.isArray(store[deal.id]) ? store[deal.id] : [];
  if (!list.some((p) => p.date.slice(0, 10) === today && p.price === net)) {
    list.push({ date: today, price: net, retailer: deal.storeName, source: 'Observed on this device' });
    list.sort((a, b) => a.date.localeCompare(b.date));
    store[deal.id] = list.slice(-60);
    writeJson(MONEY_STORAGE_KEYS.priceObservations, store);
  }
  return store[deal.id];
}

/**
 * Server observations (price_observations table via ObservationRepository)
 * have no HTTP endpoint yet. If/when one ships at
 * GET /api/price-history?dealId=<id> returning
 * { observations: [{ observed_at, observed_price, retailer_id?, source }] },
 * this picks it up automatically. Until then it 404s and we show only
 * provenance-carrying + on-device points. (Server gap flagged in README.)
 */
async function fetchServerObservations(deal: Deal): Promise<ObservedPoint[]> {
  try {
    const res = await fetch(`/api/price-history?dealId=${encodeURIComponent(deal.id)}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return [];
    const body = await res.json();
    const rows = Array.isArray(body?.observations) ? body.observations : [];
    return rows
      .filter(
        (r: any) =>
          r &&
          typeof r.observed_price === 'number' &&
          Number.isFinite(r.observed_price) &&
          typeof r.observed_at === 'string'
      )
      .map((r: any) => ({
        date: r.observed_at,
        price: r.observed_price,
        retailer: typeof r.retailer_id === 'string' ? r.retailer_id : deal.storeName,
        source: typeof r.source === 'string' && r.source ? r.source : 'Snagz price observations',
      }));
  } catch {
    return [];
  }
}

interface PriceHistoryProps {
  deal: Deal;
  currency?: SupportedCurrency;
}

export const PriceHistory: React.FC<PriceHistoryProps> = ({ deal, currency = 'USD' }) => {
  const symbol = currency === 'CAD' ? 'C$' : currency === 'GBP' ? '£' : currency === 'EUR' ? '€' : '$';
  const [localPoints, setLocalPoints] = useState<ObservedPoint[]>([]);
  const [serverPoints, setServerPoints] = useState<ObservedPoint[]>([]);

  useEffect(() => {
    setLocalPoints(recordLocalObservation(deal));
    let cancelled = false;
    fetchServerObservations(deal).then((points) => {
      if (!cancelled) setServerPoints(points);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deal.id]);

  const points = useMemo(() => {
    const all = [...provenancePoints(deal), ...serverPoints, ...localPoints];
    const seen = new Set<string>();
    return all
      .filter((p) => {
        const key = `${p.date.slice(0, 10)}:${p.price}:${p.source}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [deal, serverPoints, localPoints]);

  const lowest = points.length ? Math.min(...points.map((p) => p.price)) : undefined;

  return (
    <div className="mb-5 p-4 rounded-xl bg-[#161e32] border border-[#263452]">
      <div className="flex items-center gap-2 text-xs uppercase font-bold text-slate-300 tracking-wider">
        <TrendingDown className="w-4 h-4 text-sky-400" /> Observed price history
      </div>
      {points.length < 2 ? (
        <p className="mt-2 text-sm text-slate-400 leading-relaxed">
          Not enough observed history yet
          {points.length === 1
            ? ` — one observation on file (${symbol}${points[0].price.toFixed(2)} on ${points[0].date.slice(0, 10)}, ${points[0].source.toLowerCase()}).`
            : '.'}{' '}
          Snagz only charts prices it has actually observed, so there&rsquo;s no
          invented &ldquo;lowest in 12 months&rdquo; claim here. Check back on a
          later visit and the history will have grown.
        </p>
      ) : (
        <>
          <p className="mt-2 text-sm text-slate-300">
            {points.length} observations · lowest observed{' '}
            <span className="font-mono font-bold text-white">
              {symbol}{lowest?.toFixed(2)}
            </span>
          </p>
          <ul className="mt-2 space-y-1 text-xs text-slate-400">
            {points.slice(-8).map((p, i) => (
              <li key={`${p.date}-${p.price}-${i}`} className="flex justify-between gap-3">
                <span>{p.date.slice(0, 10)} · {p.retailer}</span>
                <span className="font-mono text-slate-200">{symbol}{p.price.toFixed(2)}</span>
                <span className="text-slate-500 truncate max-w-[40%]">{p.source}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};
