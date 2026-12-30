import React, { useEffect, useMemo, useState } from 'react';
import {
  ShoppingBag,
  Plus,
  Trash2,
  Copy,
  Check,
  AlertCircle,
  Store as StoreIcon,
} from 'lucide-react';
import { api } from '../services/api';
import type { Deal } from '../types';
import {
  buildTripPlan,
  optimizeBasket,
  priceDeal,
  formatPayEarn,
  money,
} from './dealTruth';
import { getDisplayTitle } from '../utils/seo';

interface ShoppingTripViewProps {
  onBackToDeals?: () => void;
  /** Saved deals for the one-trip plan (from App/SavedAndLists). */
  savedDeals?: Deal[];
  /** Full live deal set for the basket optimizer. */
  allDeals?: Deal[];
  onSelectDeal?: (deal: Deal) => void;
}

/**
 * One-trip plan + basket optimizer, computed client-side from the live
 * deal data already loaded. No server endpoint is used: the old
 * /api/shopping-trip/optimize plan carried prices/distances that were
 * not tied to a live deal, so it is not trusted here. Items with no
 * live priced deal are reported as unmatched — price unknown, never
 * invented. Checkout-today is always split from delayed earn-back.
 */
export const ShoppingTripView: React.FC<ShoppingTripViewProps> = ({
  onBackToDeals,
  savedDeals = [],
  allDeals,
  onSelectDeal,
}) => {
  const [items, setItems] = useState<string[]>([]);
  const [newItemInput, setNewItemInput] = useState('');
  const [fetchedDeals, setFetchedDeals] = useState<Deal[]>([]);
  const [copiedPlan, setCopiedPlan] = useState(false);

  useEffect(() => {
    if (allDeals && allDeals.length > 0) return;
    let cancelled = false;
    api
      .getDeals()
      .then((res) => {
        if (!cancelled) setFetchedDeals(res.deals || []);
      })
      .catch(() => {
        if (!cancelled) setFetchedDeals([]);
      });
    return () => {
      cancelled = true;
    };
  }, [allDeals]);

  const deals = allDeals && allDeals.length > 0 ? allDeals : fetchedDeals;
  const trip = useMemo(() => buildTripPlan(savedDeals), [savedDeals]);
  const basket = useMemo(
    () => (items.length > 0 ? optimizeBasket(items, deals) : null),
    [items, deals]
  );

  const quickSuggestions = ['Toothpaste', 'Laundry Detergent', 'Paper Towels', 'Cereal', 'Diapers', 'Coffee'];

  const handleAddItem = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (!items.some((i) => i.toLowerCase() === trimmed.toLowerCase())) {
      setItems([...items, trimmed]);
    }
    setNewItemInput('');
  };

  const handleCopyPlan = async () => {
    const lines: string[] = ['SNAGZ one-trip plan (saved deals, soonest-expiring store first):'];
    for (const [idx, group] of trip.stores.entries()) {
      lines.push(
        `${idx + 1}. ${group.storeName} — pay ${money(group.checkoutToday)} today` +
          (group.delayedValue > 0
            ? `, earn ${money(group.delayedValue)} back (net ${money(group.trueNet)})`
            : '')
      );
      for (const deal of group.deals) {
        lines.push(`   - ${getDisplayTitle(deal)}: ${formatPayEarn(priceDeal(deal))}${deal.code ? ` (code ${deal.code})` : ''}`);
      }
    }
    lines.push(
      `Total: pay ${money(trip.checkoutToday)} today` +
        (trip.delayedValue > 0 ? `, earn ${money(trip.delayedValue)} back (net ${money(trip.trueNet)})` : '')
    );
    if (trip.unknownPriceCount > 0) {
      lines.push(`${trip.unknownPriceCount} saved deal(s) have no price in the data and are not in the total.`);
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedPlan(true);
      setTimeout(() => setCopiedPlan(false), 2000);
    } catch {
      /* clipboard unavailable — plan stays on screen */
    }
  };

  const splitLine = (checkout: number, delayed: number, net: number) =>
    delayed > 0
      ? `Pay ${money(checkout)} today, earn ${money(delayed)} back (net ${money(net)})`
      : `Pay ${money(checkout)} today`;

  return (
    <div id="shopping-trip-view" className="w-full max-w-6xl mx-auto px-4 py-6 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#1f2638]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30 flex items-center gap-1">
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>One-Trip Plan &amp; Basket Optimizer</span>
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Shopping Trip</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
            Saved deals grouped by store into one ordered trip, plus a basket
            optimizer ranked by true net cost. Checkout today is always split
            from delayed earn-back; items with no live deal are never priced.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {trip.stores.length > 0 && (
            <button
              type="button"
              onClick={handleCopyPlan}
              className="px-3 py-1.5 rounded-lg bg-[#141926] border border-[#222b3e] hover:bg-[#1a2133] text-slate-200 text-xs font-semibold flex items-center gap-1.5"
            >
              {copiedPlan ? <Check className="w-3.5 h-3.5 text-blue-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedPlan ? 'Plan Copied!' : 'Copy Trip Plan'}</span>
            </button>
          )}
          {onBackToDeals && (
            <button
              type="button"
              onClick={onBackToDeals}
              className="px-3 py-1.5 rounded-lg bg-[#141926] hover:bg-[#1a2133] border border-[#222b3e] text-slate-200 text-xs font-semibold"
            >
              Back to Deals
            </button>
          )}
        </div>
      </div>

      {/* ONE-TRIP PLAN FROM SAVED DEALS */}
      <section>
        <h2 className="text-base font-bold text-white mb-3 flex items-center gap-2">
          <StoreIcon className="w-4 h-4 text-blue-400" />
          One trip from your saved deals
        </h2>
        {savedDeals.length === 0 ? (
          <div className="p-8 text-center rounded-xl bg-[#121624] border border-[#222b3e] text-sm text-slate-400">
            No saved deals yet. Tap the heart on any deal and it will be grouped
            here by store, soonest-expiring store first.
          </div>
        ) : trip.stores.length === 0 ? (
          <div className="p-8 text-center rounded-xl bg-[#121624] border border-[#222b3e] text-sm text-amber-200">
            All {trip.expiredExcluded.length} saved deal(s) have expired, so there
            is no live trip to plan. Expired deals are never shown as live.
          </div>
        ) : (
          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-blue-950/40 border border-blue-500/40 text-sm">
              <span className="font-extrabold text-white">
                {trip.stores.length} stop{trip.stores.length === 1 ? '' : 's'} —{' '}
                {splitLine(trip.checkoutToday, trip.delayedValue, trip.trueNet)}
              </span>
              {trip.unknownPriceCount > 0 && (
                <span className="block text-xs text-amber-200 mt-1">
                  {trip.unknownPriceCount} saved deal(s) have no price in the data
                  and are excluded from the total (insufficient data).
                </span>
              )}
              {trip.expiredExcluded.length > 0 && (
                <span className="block text-xs text-rose-300 mt-1">
                  {trip.expiredExcluded.length} expired saved deal(s) excluded from this trip.
                </span>
              )}
            </div>
            {trip.stores.map((group, idx) => (
              <div key={group.storeName} className="p-4 rounded-xl bg-[#121624] border border-[#222b3e]">
                <div className="flex items-center justify-between gap-3 mb-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-300 font-bold text-xs flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <span className="font-bold text-white">{group.storeName}</span>
                    <span className="text-xs text-slate-500">
                      {group.deals.length} deal{group.deals.length === 1 ? '' : 's'}
                      {group.earliestExpiry ? ` · earliest expiry ${group.earliestExpiry}` : ' · no expiry dates on file'}
                    </span>
                  </div>
                  <span className="text-xs font-mono font-bold text-blue-300">
                    {splitLine(group.checkoutToday, group.delayedValue, group.trueNet)}
                  </span>
                </div>
                <ul className="space-y-1.5 pl-8">
                  {group.deals.map((deal) => {
                    const pricing = priceDeal(deal);
                    return (
                      <li key={deal.id} className="text-xs text-slate-300 flex items-start justify-between gap-3 flex-wrap">
                        <span>
                          {onSelectDeal ? (
                            <button type="button" onClick={() => onSelectDeal(deal)} className="font-semibold text-slate-100 hover:text-blue-300 text-left">
                              {getDisplayTitle(deal)}
                            </button>
                          ) : (
                            <span className="font-semibold text-slate-100">{getDisplayTitle(deal)}</span>
                          )}
                          {deal.code && <span className="ml-2 font-mono text-blue-300">{deal.code}</span>}
                          {pricing.restrictions[0] && (
                            <span className="block text-amber-200/80">⚠ {pricing.restrictions[0]}</span>
                          )}
                          {pricing.portalWarning && (
                            <span className="block text-amber-200">⚠ {pricing.portalWarning}</span>
                          )}
                        </span>
                        <span className="font-mono text-slate-200">{formatPayEarn(pricing)}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* BASKET OPTIMIZER */}
      <section>
        <h2 className="text-base font-bold text-white mb-1">Basket optimizer</h2>
        <p className="text-xs text-slate-400 mb-3">
          Add items; Snagz picks the best live deal per item by true net cost
          (checkout today minus delayed earn-back), and compares it with the
          best single-store combo. No live deal = unmatched, never priced.
        </p>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 p-5 rounded-xl bg-[#121624] border border-[#222b3e] h-fit">
            <h3 className="text-sm font-bold text-white mb-3 flex items-center justify-between">
              <span>Your basket ({items.length})</span>
              {items.length > 0 && (
                <button type="button" onClick={() => setItems([])} className="text-xs text-slate-500 hover:text-rose-400 font-normal">
                  Clear all
                </button>
              )}
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAddItem(newItemInput);
              }}
              className="flex items-center gap-2 mb-4"
            >
              <input
                type="text"
                value={newItemInput}
                onChange={(e) => setNewItemInput(e.target.value)}
                placeholder="Add item (e.g. Colgate toothpaste)..."
                className="flex-1 px-3 py-2 rounded-lg bg-[#0d101a] border border-[#222b3e] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
              <button type="submit" className="p-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white shrink-0" aria-label="Add item">
                <Plus className="w-4 h-4" />
              </button>
            </form>
            <div className="mb-4 flex flex-wrap gap-1.5">
              {quickSuggestions.map((sug) => (
                <button
                  key={sug}
                  type="button"
                  onClick={() => handleAddItem(sug)}
                  className="px-2.5 py-1 rounded-md bg-[#141926] hover:bg-[#1a2133] border border-[#222b3e] text-[11px] text-slate-300"
                >
                  + {sug}
                </button>
              ))}
            </div>
            <div className="space-y-1.5">
              {items.map((item, idx) => (
                <div key={`${item}-${idx}`} className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#0d101a] border border-[#222b3e] text-xs text-slate-200">
                  <span className="font-medium">{item}</span>
                  <button
                    type="button"
                    onClick={() => setItems(items.filter((_, i) => i !== idx))}
                    className="p-1 text-slate-500 hover:text-rose-400"
                    aria-label={`Remove ${item}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {items.length === 0 && (
                <p className="text-center text-xs text-slate-500 py-4">
                  Basket is empty — add an item to see the best live stack for it.
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {!basket ? (
              <div className="p-8 text-center rounded-xl bg-[#121624] border border-[#222b3e] text-sm text-slate-400">
                {deals.length === 0
                  ? 'No live deals loaded yet — insufficient data to optimize a basket.'
                  : `Optimizing against ${deals.length} live deals. Add an item to start.`}
              </div>
            ) : (
              <>
                <div className="p-4 rounded-xl bg-blue-950/40 border border-blue-500/40">
                  <div className="text-xs font-bold uppercase tracking-wider text-blue-300 mb-1">
                    Best combo (true-net ranked)
                  </div>
                  <div className="text-lg font-extrabold text-white">
                    {basket.picks.length > 0
                      ? splitLine(basket.checkoutToday, basket.delayedValue, basket.trueNet)
                      : 'No matched items'}
                  </div>
                  {basket.singleStore && (
                    <div className="text-xs text-slate-300 mt-2">
                      Best single store: <strong className="text-white">{basket.singleStore.storeName}</strong>{' '}
                      covers {basket.singleStore.picks.length} of {items.length} item(s) —{' '}
                      {splitLine(basket.singleStore.checkoutToday, basket.singleStore.delayedValue, basket.singleStore.trueNet)}
                      {basket.singleStore.missing.length > 0 &&
                        ` (missing: ${basket.singleStore.missing.join(', ')})`}
                      .
                    </div>
                  )}
                </div>

                {basket.picks.map((pick) => (
                  <div key={`${pick.item}-${pick.deal.id}`} className="p-4 rounded-xl bg-[#121624] border border-[#222b3e] text-xs">
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <span className="font-bold text-white text-sm">{pick.item}</span>
                      <span className="font-mono font-bold text-blue-300">{formatPayEarn(pick.pricing)}</span>
                    </div>
                    <div className="text-slate-300 mt-1">
                      {getDisplayTitle(pick.deal)} at {pick.deal.storeName}
                      {pick.deal.code && <span className="ml-2 font-mono text-blue-300">{pick.deal.code}</span>}
                      {pick.deal.expiration?.expirationDate
                        ? ` · ends ${pick.deal.expiration.expirationDate}`
                        : ' · no expiry date on file'}
                    </div>
                    {pick.pricing.restrictions.slice(0, 2).map((r) => (
                      <div key={r} className="text-amber-200/80 mt-1 flex gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{r}</span>
                      </div>
                    ))}
                    {pick.pricing.portalWarning && (
                      <div className="text-amber-200 mt-1">⚠ {pick.pricing.portalWarning}</div>
                    )}
                  </div>
                ))}

                {basket.unmatched.length > 0 && (
                  <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-500/40 text-xs text-amber-200">
                    <strong>Insufficient data:</strong> no live priced deal found for{' '}
                    {basket.unmatched.join(', ')}. Those items are not in the totals —
                    Snagz won't invent a price for them.
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
