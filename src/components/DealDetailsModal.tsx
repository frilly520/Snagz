import React, { useState, useEffect } from 'react';
import {
  X,
  ExternalLink,
  Copy,
  Check,
  ShieldCheck,
  Clock,
  ThumbsUp,
  ThumbsDown,
  Share2,
  AlertCircle
} from 'lucide-react';
import { Deal, SupportedCurrency } from '../types';
import {
  copyToClipboard,
  formatExpirationShort,
  getDealMerchantUrl,
  getDisplayDescription,
  getDisplayStep,
  getDisplayTitle,
  hasLiveExpiry,
  isDealExpiredNow,
  isNetVerified
} from '../utils/seo';
import { priceDeal, formatPayEarn, truthScore } from './dealTruth';
import { ShareDealCard } from './money/ShareDealCard';
import { PriceHistory } from './money/PriceHistory';

interface DealDetailsModalProps {
  deal: Deal | null;
  currency?: SupportedCurrency;
  onClose: () => void;
  onVote?: (dealId: string, type: 'works' | 'doesnt_work') => void;
  onReport?: (dealId: string, reportType: string, comment?: string) => void;
  onNotify?: (message: string) => void;
}

export const DealDetailsModal: React.FC<DealDetailsModalProps> = ({
  deal,
  currency = 'USD',
  onClose,
  onVote,
  onReport,
  onNotify
}) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [userVoted, setUserVoted] = useState<'works' | 'doesnt_work' | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [reportComment, setReportComment] = useState('');
  const [reportSubmitted, setReportSubmitted] = useState(false);

  // Reset per-deal modal state whenever the selected deal changes
  useEffect(() => {
    setCopiedCode(false);
    setShareOpen(false);
    setUserVoted(null);
    setShowReport(false);
    setReportComment('');
    setReportSubmitted(false);
  }, [deal?.id]);

  // Close on Escape key
  useEffect(() => {
    if (!deal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [deal, onClose]);

  if (!deal) return null;

  const symbol =
    currency === 'CAD' ? 'C$' : currency === 'GBP' ? '£' : currency === 'EUR' ? '€' : '$';
  const formatPrice = (val: number) => {
    const sign = val < 0 ? '−' : '';
    return `${sign}${symbol}${Math.abs(val).toFixed(2)}`;
  };

  const expired = isDealExpiredNow(deal);
  const pricing = priceDeal(deal);
  const truth = truthScore(deal);
  const merchantUrl = getDealMerchantUrl(deal);
  const expiryText = formatExpirationShort(
    deal.expiration?.expirationDate,
    deal.expiration?.label
  );

  const currentPrice =
    typeof deal.currentPrice === 'number' && Number.isFinite(deal.currentPrice)
      ? deal.currentPrice
      : 0;
  const finalPrice =
    deal.savingsRecipe?.effectiveNetCost ??
    (typeof deal.estimatedFinalPrice === 'number' && Number.isFinite(deal.estimatedFinalPrice)
      ? deal.estimatedFinalPrice
      : currentPrice);
  const originalPrice =
    typeof deal.originalPrice === 'number' && Number.isFinite(deal.originalPrice)
      ? deal.originalPrice
      : undefined;
  // A $0.00 / negative net with no dated offer behind it is not a verified
  // price or savings figure — show "Not verified" instead (display-only).
  const netVerified = isNetVerified(deal);
  const savings =
    !hasLiveExpiry(deal)
      ? 0
      : deal.estimatedSavingsDollar ??
        (originalPrice !== undefined && originalPrice > finalPrice
          ? Number((originalPrice - Math.max(0, finalPrice)).toFixed(2))
          : 0);

  const handleCopyCode = async () => {
    if (!deal.code) return;
    await copyToClipboard(deal.code);
    setCopiedCode(true);
    onNotify?.(`Code "${deal.code}" copied to clipboard`);
    setTimeout(() => setCopiedCode(false), 2400);
  };

  const handleShare = () => setShareOpen(true);

  const handleVoteAction = (type: 'works' | 'doesnt_work') => {
    if (userVoted) return;
    setUserVoted(type);
    onVote?.(deal.id, type);
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onReport?.(deal.id, 'issue', reportComment);
    setReportSubmitted(true);
    setTimeout(() => {
      setShowReport(false);
      setReportSubmitted(false);
      setReportComment('');
    }, 2000);
  };

  const steps: string[] =
    deal.howToGetSteps && deal.howToGetSteps.length > 0
      ? deal.howToGetSteps.map((s) => getDisplayStep(deal, s.replace(/^\d+[\.\)]\s*/, '')))
      : [
          `Visit ${deal.storeName} online or in-store`,
          deal.code
            ? `Apply promo code "${deal.code}" at checkout`
            : 'Promotional discount applies automatically in cart or with store loyalty account',
          deal.savingsRecipe?.totalRewardsEarned
            ? `Earn ${formatPrice(deal.savingsRecipe.totalRewardsEarned)} in store rewards`
            : 'Verify price and any store-specific limits at checkout',
          netVerified
            ? `Complete purchase for an estimated net of ${formatPrice(finalPrice)}`
            : 'Net cost not verified — this offer has no expiry date on file, so confirm it before shopping.'
        ];

  return (
    <div
      id="deal-details-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <div
        id="deal-details-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="deal-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-xl bg-[#111726] border border-[#26334f] rounded-2xl p-5 sm:p-6 shadow-2xl my-6 max-h-[92vh] overflow-y-auto"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#1e283e] mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#0a0e18] border border-[#24304a] flex items-center justify-center p-1.5 shrink-0">
              <img
                src={deal.storeLogo}
                alt={deal.storeName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded"
              />
            </div>
            <div className="min-w-0">
              <h2 className="font-extrabold text-base text-white truncate">{deal.storeName}</h2>
              <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                <span>{deal.storeDomain}</span>
                {expiryText && (
                  <>
                    <span>•</span>
                    <span className={expired ? 'text-rose-300 font-semibold' : 'text-slate-300'}>
                      {expiryText}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleShare}
              title="Share this deal (link + QR card)"
              className="min-h-[40px] px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 bg-[#182238] text-slate-200 hover:text-white border-[#293857]"
            >
              <Share2 className="w-4 h-4" />
              <span>Share</span>
            </button>
            <button
              id="btn-close-deal-details"
              type="button"
              onClick={onClose}
              aria-label="Close deal details"
              className="min-w-[40px] min-h-[40px] rounded-xl text-slate-400 hover:text-white hover:bg-[#1a243b] flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Expired Notice if applicable */}
        {expired && (
          <div className="mb-4 p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/35 text-sm text-rose-200 flex items-center gap-2.5 font-semibold">
            <AlertCircle className="w-5 h-5 text-rose-300 shrink-0" />
            <span>This deal has expired and may no longer be available at this price.</span>
          </div>
        )}

        {/* Title & Description */}
        <div className="mb-5">
          <h3 id="deal-modal-title" className="text-xl sm:text-2xl font-black text-white leading-snug mb-2">
            {getDisplayTitle(deal)}
          </h3>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            {getDisplayDescription(deal)}
          </p>
        </div>

        {/* Price & Savings Summary Box */}
        <div className="mb-5 p-4 rounded-xl bg-[#161e32] border border-[#263452]">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <span className="text-xs uppercase font-bold text-slate-400 tracking-wider block mb-1">
                Sale Price
              </span>
              <span className="text-lg sm:text-xl font-black text-white font-mono">
                {formatPrice(currentPrice)}
              </span>
            </div>

            <div>
              <span className="text-xs uppercase font-bold text-slate-400 tracking-wider block mb-1">
                Regular
              </span>
              <span className="text-lg sm:text-xl font-bold text-slate-400 line-through font-mono">
                {originalPrice !== undefined ? formatPrice(originalPrice) : '—'}
              </span>
            </div>

            <div>
              <span className="text-xs uppercase font-bold text-sky-300 tracking-wider block mb-1">
                Savings
              </span>
              <span className="text-lg sm:text-xl font-black text-sky-300 font-mono">
                {!hasLiveExpiry(deal)
                  ? 'Not verified'
                  : savings > 0
                    ? formatPrice(savings)
                    : 'Verified'}
              </span>
            </div>
          </div>
        </div>

        {/* Truth score: evidence only — zero evidence = Unverified, no number */}
        <div className="mb-5 p-4 rounded-xl bg-[#0e1424] border border-[#263452]">
          <div className="flex items-center justify-between gap-3 mb-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-sky-400" />
              <span>Truth Score</span>
            </h4>
            <span className={`text-sm font-black ${truth.score === null ? 'text-amber-300' : 'text-sky-300'}`}>
              {truth.score === null ? 'Unverified' : `${truth.score}/100 — ${truth.label}`}
            </span>
          </div>
          <ul className="space-y-1 text-xs">
            {truth.evidence.map((e) => (
              <li key={e.label} className={e.present ? 'text-slate-300' : 'text-slate-500'}>
                {e.present ? '✓' : '✗'} {e.label}
                {e.present && e.points > 0 ? ` (+${e.points})` : ''}
              </li>
            ))}
          </ul>
          <div className="mt-3 pt-3 border-t border-[#1e283e] text-sm font-bold text-white">
            {formatPayEarn(pricing)}
          </div>
          {pricing.restrictions.length > 0 && (
            <div className="mt-2">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-1">Restrictions &amp; exclusions</div>
              <ul className="space-y-1 text-xs text-amber-200/90">
                {pricing.restrictions.map((r) => (
                  <li key={r} className="flex items-start gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-px" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {pricing.portalWarning && (
            <div className="mt-3 p-2.5 rounded-lg bg-amber-950/50 border border-amber-500/40 text-xs text-amber-200 flex gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{pricing.portalWarning}</span>
            </div>
          )}
          {pricing.warnings.filter((w) => w !== pricing.portalWarning).map((w) => (
            <div key={w} className="mt-2 text-xs text-slate-400">{w}</div>
          ))}
        </div>

        {/* Copy & Shop Promo Code Box if Code Exists */}
        {deal.code && (
          <div className="mb-5 p-4 rounded-xl bg-[#0b101d] border border-dashed border-blue-400/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs uppercase font-bold text-slate-400 tracking-wider block">
                Promo Code
              </span>
              <span className="text-xl font-black font-mono text-white tracking-wider">
                {deal.code}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-95 ${
                copiedCode
                  ? 'bg-sky-500/25 border border-sky-400/60 text-sky-100'
                  : 'bg-blue-600 hover:bg-blue-500 text-white'
              }`}
            >
              {copiedCode ? <Check className="w-4 h-4 text-sky-300" /> : <Copy className="w-4 h-4" />}
              <span>{copiedCode ? 'Code Copied!' : 'Copy Code'}</span>
            </button>
          </div>
        )}

        <PriceHistory deal={deal} currency={currency} />

        {/* How to Get This Price */}
        <div className="mb-5">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-300 mb-3 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-sky-400" />
            <span>How to Get This Price</span>
          </h4>

          <div className="space-y-2.5">
            {steps.map((step, idx) => (
              <div
                key={idx}
                className="flex items-start gap-3 p-3.5 rounded-xl bg-[#141b2d] border border-[#222d44]"
              >
                <div className="w-6 h-6 rounded-full bg-blue-600/20 border border-blue-400/40 text-blue-300 text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </div>
                <div className="text-sm text-slate-200 leading-relaxed">
                  {step}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Final Net Price Banner */}
        <div className="mb-5 p-4 rounded-xl bg-[#0e1424] border border-blue-500/35 flex items-center justify-between gap-3">
          <div>
            <span className="text-xs uppercase font-bold text-sky-300 tracking-wider block">
              {finalPrice < 0 && hasLiveExpiry(deal) ? 'Net Profit (Moneymaker)' : 'Estimated Net Cost'}
            </span>
            <span className="text-2xl sm:text-3xl font-black text-white font-mono">
              {!netVerified ? 'Not verified' : formatPrice(finalPrice)}
            </span>
          </div>

          {savings > 0 && hasLiveExpiry(deal) && (
            <div className="text-right">
              <span className="text-xs uppercase font-bold text-slate-400 tracking-wider block">
                Total Savings
              </span>
              <span className="text-lg font-black text-sky-300 font-mono">
                {formatPrice(savings)}
                {originalPrice && originalPrice > 0
                  ? ` (${Math.round((savings / originalPrice) * 100)}% off)`
                  : ''}
              </span>
            </div>
          )}
        </div>

        {/* Primary Retailer Launch CTA */}
        <a
          id="btn-modal-open-store-deal"
          href={merchantUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full min-h-[48px] py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm sm:text-base font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.99] shadow-lg shadow-blue-950/60 mb-4"
        >
          <span>Shop at {deal.storeName}</span>
          <ExternalLink className="w-4 h-4" />
        </a>

        <p className="text-[11px] leading-relaxed text-slate-500 -mt-2 mb-4">
          Snagz may earn a commission from qualifying purchases made through retailer links, at no extra cost to you. Commissions do not affect deal rankings.
        </p>

        {/* Community Verification & Report Footer */}
        <div className="pt-3.5 border-t border-[#1e283e] flex flex-wrap items-center justify-between gap-3 text-sm text-slate-400">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-300">Did this work?</span>
            <button
              type="button"
              onClick={() => handleVoteAction('works')}
              disabled={userVoted !== null}
              className={`min-h-[36px] flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-bold transition-colors ${
                userVoted === 'works'
                  ? 'bg-sky-500/20 text-sky-200 border-sky-400/50'
                  : 'bg-[#151d30] border-[#25324e] text-slate-200 hover:text-white'
              }`}
            >
              <ThumbsUp className="w-3.5 h-3.5" />
              <span>Worked</span>
            </button>
            <button
              type="button"
              onClick={() => handleVoteAction('doesnt_work')}
              disabled={userVoted !== null}
              className={`min-h-[36px] flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-bold transition-colors ${
                userVoted === 'doesnt_work'
                  ? 'bg-rose-500/20 text-rose-200 border-rose-400/50'
                  : 'bg-[#151d30] border-[#25324e] text-slate-300 hover:text-rose-200'
              }`}
            >
              <ThumbsDown className="w-3.5 h-3.5" />
              <span>Expired</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowReport(!showReport)}
            className="text-slate-400 hover:text-slate-200 underline text-xs font-medium"
          >
            Report Issue
          </button>
        </div>

        {/* Collapsible Report Form */}
        {showReport && (
          <form onSubmit={handleReportSubmit} className="mt-3 p-3.5 rounded-xl bg-[#141b2d] border border-[#24304a] text-sm">
            {reportSubmitted ? (
              <div className="text-sky-300 font-bold py-1 text-center">
                Thanks — we’ve logged your report for review.
              </div>
            ) : (
              <>
                <label className="block text-slate-200 mb-1.5 font-semibold text-xs">
                  What’s wrong with this deal?
                </label>
                <input
                  type="text"
                  value={reportComment}
                  onChange={(e) => setReportComment(e.target.value)}
                  placeholder="e.g. Promo code expired, price changed, out of stock..."
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[#0b101d] border border-[#263452] text-white text-sm mb-2.5 focus:outline-none focus:border-blue-500"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowReport(false)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
                  >
                    Submit Report
                  </button>
                </div>
              </>
            )}
          </form>
        )}
      </div>
      {shareOpen && (
        <ShareDealCard deal={deal} currency={currency} onClose={() => setShareOpen(false)} onNotify={onNotify} />
      )}
    </div>
  );
};
