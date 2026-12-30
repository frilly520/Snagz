import React, { useState } from 'react';
import {
  Flame,
  ArrowRight,
  Copy,
  Check,
  ExternalLink,
  Layers
} from 'lucide-react';
import { Deal, BestDealEvaluation, SupportedCurrency } from '../types';
import { copyToClipboard, getDealMerchantUrl, getDisplayDescription, getDisplayNetPrice, getDisplayTitle } from '../utils/seo';

interface BestDealBannerProps {
  deal: Deal;
  evaluation: BestDealEvaluation;
  isSaved?: boolean;
  currency?: SupportedCurrency;
  onToggleSave?: (dealId: string) => void;
  onOpenDetails?: (deal: Deal) => void;
  onOpenAddToList?: (deal: Deal) => void;
  onTriggerConfirmation?: (deal: Deal) => void;
  onOpenCompareModal?: () => void;
}

export const BestDealBanner: React.FC<BestDealBannerProps> = ({
  deal,
  evaluation,
  currency = 'USD',
  onOpenDetails,
  onOpenCompareModal
}) => {
  const [copied, setCopied] = useState(false);

  const formatPrice = (val: number) => {
    const symbol = currency === 'CAD' ? 'C$' : currency === 'GBP' ? '£' : currency === 'EUR' ? '€' : '$';
    const sign = val < 0 ? '−' : '';
    return `${sign}${symbol}${Math.abs(val).toFixed(2)}`;
  };

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!deal.code) return;
    await copyToClipboard(deal.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2400);
  };

  // A $0.00 / negative net with no dated offer behind it is not a verified
  // #1 pick price — show "Not verified" and no SAVE line instead.
  const displayNet = getDisplayNetPrice(deal);
  const finalPrice =
    displayNet ??
    deal.savingsRecipe?.effectiveNetCost ??
    evaluation.estimatedEffectivePrice ??
    deal.estimatedFinalPrice ??
    deal.currentPrice ??
    0;
  const originalPrice = evaluation.regularPrice ?? deal.originalPrice;
  const savings =
    displayNet === undefined
      ? 0
      : evaluation.estimatedTotalSavings ??
        (originalPrice !== undefined && originalPrice > finalPrice ? originalPrice - finalPrice : 0);
  const merchantUrl = getDealMerchantUrl(deal);

  return (
    <div
      id="best-deal-engine-hero"
      className="snagz-card rounded-2xl p-5 sm:p-6"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        {/* Left Side: Product Details & Store */}
        <div className="flex items-start gap-4 flex-1 min-w-0">
          <div className="w-14 h-14 rounded-xl bg-[#0b0f1a] border border-[#24304a] p-2 flex items-center justify-center shrink-0">
            <img
              src={deal.storeLogo}
              alt={deal.storeName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain rounded"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-200 bg-amber-500/15 border border-amber-400/35 px-2.5 py-0.5 rounded-full">
                <Flame className="w-3.5 h-3.5 text-amber-300" />
                <span>#1 TOP SNAG</span>
              </span>
              <span className="text-sm font-bold text-slate-200">
                {deal.storeName}
              </span>
              <span className="text-xs text-slate-400 hidden md:inline">
                • Ranked by verified net cost
              </span>
            </div>

            <button
              type="button"
              onClick={() => onOpenDetails && onOpenDetails(deal)}
              className="text-left text-lg sm:text-xl font-extrabold text-white hover:text-blue-300 transition-colors line-clamp-1 block w-full"
            >
              {getDisplayTitle(deal)}
            </button>

            <p className="text-sm text-slate-400 line-clamp-1 mt-1">
              {evaluation.whyBestDealExplanation || getDisplayDescription(deal)}
            </p>
          </div>
        </div>

        {/* Right Side: Price, Savings & CTAs */}
        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-4 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#1e283e]">
          <div className="text-left lg:text-right">
            <div className="flex items-baseline gap-2">
              {displayNet === undefined ? (
                <span className="text-2xl sm:text-3xl font-black text-slate-400 font-mono">
                  Not verified
                </span>
              ) : (
                <span className="text-2xl sm:text-3xl font-black text-white font-mono">
                  {formatPrice(finalPrice)}
                </span>
              )}
              {displayNet !== undefined && originalPrice !== undefined && originalPrice > finalPrice && (
                <span className="text-sm text-slate-400 line-through font-mono">
                  {formatPrice(originalPrice)}
                </span>
              )}
            </div>
            {savings > 0 && (
              <span className="text-xs sm:text-sm font-bold text-sky-300 block">
                SAVE {formatPrice(savings)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {deal.code && (
              <button
                type="button"
                onClick={handleCopy}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-mono font-bold flex items-center gap-1.5 transition-all active:scale-95 ${
                  copied
                    ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                    : 'bg-[#182238] hover:bg-[#22304f] border-[#2d3d61] text-slate-100'
                }`}
                title={`Copy code ${deal.code}`}
              >
                {copied ? <Check className="w-4 h-4 text-sky-300" /> : <Copy className="w-4 h-4 text-slate-400" />}
                <span>{copied ? 'Copied!' : deal.code}</span>
              </button>
            )}

            {onOpenCompareModal && (
              <button
                type="button"
                onClick={onOpenCompareModal}
                title="Compare offers"
                className="hidden sm:flex min-h-[44px] items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#151d30] hover:bg-[#1e2942] border border-[#25324e] text-sm font-semibold text-slate-200 hover:text-white transition-colors"
              >
                <Layers className="w-4 h-4 text-blue-400" />
                <span>Compare</span>
              </button>
            )}

            <a
              href={merchantUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => { if (deal.code) void copyToClipboard(deal.code); }}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold transition-all active:scale-95 flex items-center gap-1.5 shadow-md shadow-blue-950/50"
            >
              <span>Shop{deal.code ? ' (code copied)' : ''}</span>
              <ArrowRight className="w-4 h-4" />
            </a>

            <a
              href={merchantUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Shop ${deal.storeName}`}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-[#182238] hover:bg-[#22304f] border border-[#2d3d61] text-sky-300 hover:text-white flex items-center justify-center transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
