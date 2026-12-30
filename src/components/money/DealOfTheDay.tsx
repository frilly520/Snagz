import React, { useMemo, useState } from 'react';
import { CalendarDays, Share2 } from 'lucide-react';
import { Deal, SupportedCurrency } from '../../types';
import {
  formatExpirationShort,
  getDisplayNetPrice,
  getDisplayTitle,
  hasLiveExpiry,
  isDealExpiredNow,
} from '../../utils/seo';
import { ShareDealCard } from './ShareDealCard';

export interface DealOfTheDayPick {
  deal: Deal;
  /** True net (checkout today minus delayed rewards/rebates). */
  trueNet: number;
  checkoutToday?: number;
  delayedValue?: number;
  /** Only set when a regular price is on file — never invented. */
  savings?: number;
  savingsPct?: number;
  valueScore: number;
  /** How many live deals qualified today. */
  qualifiedCount: number;
  dateKey: string;
}

function dateKeyOf(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Small deterministic string hash (FNV-1a) — same input, same pick, all day. */
export function hashString(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Deterministic Deal of the Day.
 *
 * Eligibility (all must hold — no filler picks):
 *  - not expired, and carries a real future expiry (or an explicit
 *    no-expiry exemption, e.g. a $0 free_offer) via hasLiveExpiry
 *  - verification status is not EXPIRED / INVALID / POSSIBLY_EXPIRED
 *  - a displayable true-net price exists (dateless $0/negative nets are
 *    unverified and never qualify)
 *  - real value evidence: savings vs. a regular price on file, an
 *    estimated-savings figure from the pipeline, or a strong deal
 *    score + data confidence (collected deals often lack a regular
 *    price; savings are only displayed when actually known)
 *
 * Ranking is by value: savings % + capped savings $ + deal score +
 * data confidence. The day's pick rotates deterministically through the
 * top 7 by hashing the calendar date, so everyone sees the same pick
 * all day and it changes tomorrow. Returns null when nothing qualifies —
 * the UI shows an honest insufficient-data state instead of inventing one.
 */
export function pickDealOfTheDay(deals: Deal[], now = new Date()): DealOfTheDayPick | null {
  const candidates: DealOfTheDayPick[] = [];
  for (const deal of deals) {
    if (isDealExpiredNow(deal) || !hasLiveExpiry(deal)) continue;
    const status = deal.verification?.status;
    if (status === 'EXPIRED' || status === 'INVALID' || status === 'POSSIBLY_EXPIRED') continue;
    const trueNet =
      deal.savingsRecipe?.trueNetCost ?? getDisplayNetPrice(deal);
    if (trueNet === undefined || !Number.isFinite(trueNet)) continue;
    const original = deal.originalPrice;
    const savings =
      original && Number.isFinite(original) && original > Math.max(0, trueNet)
        ? original - Math.max(0, trueNet)
        : undefined;
    const savingsPct =
      savings !== undefined && original ? Math.min(100, (savings / original) * 100) : undefined;
    const estimatedSavings =
      deal.estimatedSavingsDollar && deal.estimatedSavingsDollar > 0
        ? deal.estimatedSavingsDollar
        : undefined;
    // A known regular price at/below the net means no deal, whatever the score says.
    if (original && Number.isFinite(original) && Math.max(0, trueNet) >= original) continue;
    const strongScore = (deal.dealScore ?? 0) >= 75 && (deal.dataConfidence ?? 0) >= 50;
    if (savings === undefined && estimatedSavings === undefined && !strongScore) continue;
    // Freshness preference: a deal observed today beats an equal-value
    // deal last observed days ago (Dec 30 pick was 2 days stale).
    const observedRaw = (deal as any).observedAt || deal.verification?.lastChecked || deal.createdAt;
    const observedMs = observedRaw ? Date.parse(observedRaw) : NaN;
    const ageH = Number.isFinite(observedMs) ? (now.getTime() - observedMs) / 3600000 : Infinity;
    const freshnessBonus = ageH <= 24 ? 15 : ageH <= 48 ? 8 : ageH <= 72 ? 3 : 0;
    const valueScore =
      (savingsPct ?? deal.estimatedSavingsPercent ?? 0) +
      Math.min(40, savings ?? estimatedSavings ?? 0) +
      (deal.dealScore ?? 0) * 0.3 +
      (deal.dataConfidence ?? 0) * 0.2 +
      freshnessBonus;
    candidates.push({
      deal,
      trueNet,
      checkoutToday: deal.savingsRecipe?.checkoutToday ?? deal.savingsRecipe?.outOfPocketToday,
      delayedValue: deal.savingsRecipe?.delayedValue,
      savings,
      savingsPct,
      valueScore,
      qualifiedCount: 0,
      dateKey: dateKeyOf(now),
    });
  }
  if (candidates.length === 0) return null;
  candidates.sort(
    (a, b) => b.valueScore - a.valueScore || a.deal.id.localeCompare(b.deal.id)
  );
  const top = candidates.slice(0, Math.min(7, candidates.length));
  const pick = top[hashString(`snagz-dotd:${dateKeyOf(now)}`) % top.length];
  return { ...pick, qualifiedCount: candidates.length };
}

interface DealOfTheDayProps {
  deals: Deal[];
  isLoading?: boolean;
  currency?: SupportedCurrency;
  onOpenDetails?: (deal: Deal) => void;
  onNotify?: (message: string) => void;
}

export const DealOfTheDay: React.FC<DealOfTheDayProps> = ({
  deals,
  isLoading = false,
  currency = 'USD',
  onOpenDetails,
  onNotify,
}) => {
  const [shareOpen, setShareOpen] = useState(false);
  const symbol = currency === 'CAD' ? 'C$' : currency === 'GBP' ? '£' : currency === 'EUR' ? '€' : '$';
  const pick = useMemo(() => pickDealOfTheDay(deals), [deals]);

  if (isLoading && deals.length === 0) return null;

  if (!pick) {
    return (
      <section
        aria-label="Deal of the day"
        className="mb-5 rounded-2xl border border-[#26334f] bg-[#0f1422] px-4 sm:px-5 py-4"
      >
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-sky-300">
          <CalendarDays className="w-4 h-4" /> Deal of the Day
        </div>
        <p className="mt-1.5 text-sm text-slate-400">
          No live deal with a verified price and real savings qualifies today, so
          we&rsquo;re not inventing one. Check back after the next refresh.
        </p>
      </section>
    );
  }

  const { deal } = pick;
  const expiry = formatExpirationShort(deal.expiration?.expirationDate, deal.expiration?.label);
  const netLine =
    pick.trueNet < 0
      ? `FREE + ${symbol}${Math.abs(pick.trueNet).toFixed(2)} back`
      : pick.trueNet === 0
        ? `${symbol}0.00 FREE`
        : `${symbol}${pick.trueNet.toFixed(2)}`;

  return (
    <section
      aria-label="Deal of the day"
      className="mb-5 rounded-2xl border border-amber-400/40 bg-gradient-to-r from-[#1a1608] via-[#12100a] to-[#0a0d14] px-4 sm:px-5 py-4 sm:py-5"
    >
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-300">
          <CalendarDays className="w-4 h-4" /> Deal of the Day
          <span className="normal-case tracking-normal font-semibold text-slate-400">
            picked from {pick.qualifiedCount} qualifying live deals
          </span>
        </div>
        {expiry && <span className="text-xs text-slate-400">{expiry}</span>}
      </div>

      <div className="mt-2 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
        <div className="flex-1 min-w-0">
          <div className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
            {deal.storeName}
          </div>
          <h2 className="text-lg sm:text-xl font-black text-white leading-snug line-clamp-2">
            {getDisplayTitle(deal)}
          </h2>
          <div className="mt-1 text-sm text-slate-300 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span>
              True net <span className="font-mono font-black text-white">{netLine}</span>
            </span>
            {deal.originalPrice !== undefined && (
              <span className="text-slate-400">
                reg. <span className="line-through font-mono">{symbol}{deal.originalPrice.toFixed(2)}</span>
              </span>
            )}
            {pick.savings !== undefined && pick.savingsPct !== undefined ? (
              <span className="text-sky-300 font-bold">
                save {symbol}{pick.savings.toFixed(2)} ({Math.round(pick.savingsPct)}%)
              </span>
            ) : deal.estimatedSavingsDollar ? (
              <span className="text-sky-300 font-bold">
                est. save {symbol}{deal.estimatedSavingsDollar.toFixed(2)}
              </span>
            ) : deal.discountDisplay ? (
              <span className="text-sky-300 font-bold">{deal.discountDisplay}</span>
            ) : null}
            {pick.checkoutToday !== undefined &&
              pick.delayedValue !== undefined &&
              pick.delayedValue > 0 && (
                <span className="text-xs text-slate-400">
                  pay {symbol}{pick.checkoutToday.toFixed(2)} today, {symbol}
                  {pick.delayedValue.toFixed(2)} back later in rewards/rebates
                </span>
              )}
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenDetails?.(deal)}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold active:scale-[0.98] transition-all"
          >
            View deal
          </button>
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            aria-label="Share deal of the day"
            className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#182238] hover:bg-[#22304f] border border-[#2d3d61] text-slate-100 text-sm font-bold flex items-center gap-1.5 active:scale-[0.98] transition-all"
          >
            <Share2 className="w-4 h-4" /> Share
          </button>
        </div>
      </div>
      {shareOpen && (
        <ShareDealCard deal={deal} currency={currency} onClose={() => setShareOpen(false)} onNotify={onNotify} />
      )}
    </section>
  );
};
