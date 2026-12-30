import React, { useState, useRef, useEffect, memo } from 'react';
import {
  Heart,
  ArrowRight,
  ShieldCheck,
  Clock,
  ExternalLink,
  Copy,
  Check,
  MoreVertical,
  EyeOff,
  Bookmark,
  Flag,
  Share2,
  ThumbsUp,
  ThumbsDown,
  Flame,
  Layers,
  Truck,
  ListPlus,
  AlertCircle
} from 'lucide-react';
import { Deal, SupportedCurrency } from '../types';
import {
  copyToClipboard,
  formatExpirationShort,
  getDealMerchantUrl,
  getDisplayDescription,
  getDisplayDiscount,
  getDisplayNetPrice,
  getDisplayTitle,
  hasLiveExpiry,
  isDealExpiredNow,
  isNetVerified,
  isVerifiedFree,
  isVerifiedMoneyMaker
} from '../utils/seo';
import { getDealStoreLogoPath } from '../utils/storeLogos';
import { priceDeal, formatPayEarn, truthScore } from './dealTruth';
import { ShareDealCard } from './money/ShareDealCard';

interface CouponCardProps {
  deal: Deal;
  isSaved?: boolean;
  currency?: SupportedCurrency;
  onToggleSave?: (dealId: string) => void;
  onOpenDetails?: (deal: Deal) => void;
  onOpenAddToList?: (deal: Deal) => void;
  onVote?: (dealId: string, type: 'works' | 'doesnt_work') => void;
  onOpenWhyNotFree?: (deal: Deal) => void;
  onTriggerConfirmation?: (deal: Deal) => void;
  onHideDeal?: (deal: Deal) => void;
  onReportDeal?: (deal: Deal) => void;
  onNotify?: (message: string) => void;
}

const CouponCardInner: React.FC<CouponCardProps> = ({
  deal,
  isSaved = false,
  currency = 'USD',
  onToggleSave,
  onOpenDetails,
  onOpenAddToList,
  onVote,
  onHideDeal,
  onReportDeal,
  onNotify
}) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [localVote, setLocalVote] = useState<'works' | 'doesnt_work' | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
    };
    if (showMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showMenu]);

  const currencySymbol =
    currency === 'CAD' ? 'C$' : currency === 'GBP' ? '£' : currency === 'EUR' ? '€' : '$';

  const formatPrice = (val: number) => {
    if (!Number.isFinite(val)) return `${currencySymbol}0.00`;
    const sign = val < 0 ? '−' : '';
    return `${sign}${currencySymbol}${Math.abs(val).toFixed(2)}`;
  };

  const expired = isDealExpiredNow(deal);
  const merchantUrl = getDealMerchantUrl(deal);

  // Compute honest net price (preserving negative moneymaker nets if present in savingsRecipe).
  // A $0.00 / negative net with no dated offer behind it is NOT a verified
  // price — display it as "Not verified" instead (display-only rule).
  const rawNet =
    deal.savingsRecipe?.effectiveNetCost ??
    (deal.estimatedFinalPrice !== undefined ? deal.estimatedFinalPrice : deal.currentPrice);
  const hasRawNet = typeof rawNet === 'number' && Number.isFinite(rawNet);
  const displayNet = getDisplayNetPrice(deal);
  const netUnverified = hasRawNet && displayNet === undefined;
  const hasPrice = displayNet !== undefined;
  const displayPrice = hasPrice ? displayNet : 0;
  const originalPrice =
    typeof deal.originalPrice === 'number' && Number.isFinite(deal.originalPrice)
      ? deal.originalPrice
      : undefined;
  // Savings figures are computed from the display net, never from an
  // unverified $0 / negative net — a dateless $0 net cannot produce
  // "SAVE $9.58" via any path.
  const savingsAmount = !isNetVerified(deal)
    ? 0
    : deal.estimatedSavingsDollar ??
      (originalPrice !== undefined && hasPrice && originalPrice > displayPrice
        ? Number((originalPrice - Math.max(0, displayPrice)).toFixed(2))
        : 0);
  const savingsPct = !isNetVerified(deal)
    ? 0
    : deal.estimatedSavingsPercent ??
      deal.discountPercent ??
      (originalPrice && originalPrice > 0 && savingsAmount > 0
        ? Math.round((savingsAmount / originalPrice) * 100)
        : 0);

  // Honest, data-driven status badges (zero green, zero purple)
  // "Verified Today" needs a real future expiry: seed records carry
  // VERIFIED_ACTIVE with a lastChecked re-stamped on every deploy, so the
  // status alone cannot prove the offer is live today.
  const isVerified =
    !expired &&
    hasLiveExpiry(deal) &&
    (deal.verification?.status === 'VERIFIED_ACTIVE' ||
      deal.verification?.status === 'ACTIVE');
  const isHot = !expired && (isVerifiedMoneyMaker(deal) || (deal.dealScore ?? 0) >= 92);
  const isStackable =
    !expired &&
    (Boolean(deal.stacking?.isStackable) ||
      (deal.savingsRecipe?.coupons?.length ?? 0) > 0 ||
      (deal.savingsRecipe?.rewardsEarned?.length ?? 0) > 0);
  const hasFreeShipping =
    !expired &&
    (deal.freeClassification === 'FREE_SHIPPING' ||
      Boolean(deal.stacking?.components?.some((c) => c.type === 'free_shipping')));
  const isFree =
    !expired &&
    isVerifiedFree(deal);

  const expiryText = formatExpirationShort(
    deal.expiration?.expirationDate,
    deal.expiration?.label
  );

  // Discount callout badge text
  const discountHighlight = (() => {
    if (isVerifiedMoneyMaker(deal)) {
      const profit = deal.moneyMakerAmount || Math.abs(displayPrice);
      return `+${currencySymbol}${profit.toFixed(2)} BACK`;
    }
    if (isFree) return '100% FREE';
    // "100% OFF" is itself a free claim — only show it for a dated deal.
    if (savingsPct >= 15 && (savingsPct < 100 || hasLiveExpiry(deal))) return `${Math.round(savingsPct)}% OFF`;
    // The SAVE callout assumes the net is real — never show it for an
    // unverified $0 / negative net.
    if (savingsAmount > 0 && isNetVerified(deal)) return `SAVE ${formatPrice(savingsAmount)}`;
    const displayDiscount = getDisplayDiscount(deal);
    if (displayDiscount && displayDiscount.length <= 22) {
      return displayDiscount.toUpperCase();
    }
    return null;
  })();

  const handleCardClick = () => {
    if (onOpenDetails) onOpenDetails(deal);
  };

  const handleCopyAndShop = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!deal.code) return;
    await copyToClipboard(deal.code);
    setCopiedCode(true);
    onNotify?.(`Code "${deal.code}" copied — tap Shop to use it at ${deal.storeName}`);
    setTimeout(() => setCopiedCode(false), 2600);
  };

  const handleShareDeal = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShareOpen(true);
  };

  const handleQuickVote = (e: React.MouseEvent, type: 'works' | 'doesnt_work') => {
    e.stopPropagation();
    if (localVote === type) return;
    setLocalVote(type);
    onVote?.(deal.id, type);
    onNotify?.(
      type === 'works'
        ? `Thanks! Marked "${deal.storeName}" deal as working.`
        : `Flagged for review — thanks for keeping Snagz accurate.`
    );
  };

  const worksCount = (deal.verification?.userConfirmations ?? 0) + (localVote === 'works' ? 0 : 0);
  const failedCount = deal.verification?.userFailureReports ?? 0;

  // Evidence-based truth score + checkout/delayed split (dealTruth.ts).
  // Zero evidence renders "Unverified" with no number — never a default.
  const pricing = priceDeal(deal);
  const truth = truthScore(deal);

  return (
    <article
      id={`deal-card-${deal.id}`}
      onClick={handleCardClick}
      className={`snagz-card group flex flex-col justify-between rounded-2xl p-5 sm:p-6 cursor-pointer relative ${
        expired ? 'opacity-65 hover:opacity-90 border-rose-500/25' : 'hover:-translate-y-0.5'
      }`}
    >
      <div>
        {/* Row 1: Store identity & top-right quick actions */}
        <div className="flex items-start justify-between gap-3 mb-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-white border border-[#24304a] flex items-center justify-center p-1.5 shrink-0">
              {getDealStoreLogoPath(deal) && !logoError ? (
                <img
                  src={getDealStoreLogoPath(deal)}
                  alt={deal.storeName}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="w-full h-full object-contain rounded"
                  onError={() => setLogoError(true)}
                />
              ) : (
                <span className="text-sm font-black text-blue-600">
                  {(deal.storeName || 'S').slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-extrabold text-white group-hover:text-blue-300 transition-colors truncate">
                {deal.storeName}
              </div>
              {expiryText ? (
                <div
                  className={`flex items-center gap-1 text-xs mt-0.5 ${
                    expired
                      ? 'text-rose-300 font-semibold'
                      : deal.expiration?.isExpiringSoon
                        ? 'text-amber-300 font-semibold'
                        : 'text-slate-400'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{expiryText}</span>
                </div>
              ) : (
                <div className="text-xs text-slate-400 truncate mt-0.5">
                  {deal.category || 'Verified Offer'}
                </div>
              )}
            </div>
          </div>

          {/* Save, Share, More Actions */}
          <div className="flex items-center gap-1.5 shrink-0" ref={menuRef}>
            <button
              id={`btn-share-${deal.id}`}
              type="button"
              onClick={handleShareDeal}
              title="Share Deal"
              aria-label={`Share ${getDisplayTitle(deal)}`}
              className="min-w-[38px] min-h-[38px] px-2.5 rounded-xl border transition-all active:scale-95 flex items-center justify-center gap-1 text-xs font-bold bg-[#172034] text-slate-300 hover:text-white border-[#26334f] hover:border-slate-500"
            >
              <Share2 className="w-4 h-4" />
            </button>

            <button
              id={`btn-save-${deal.id}`}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSave?.(deal.id);
              }}
              title={isSaved ? 'Remove from Saved' : 'Save Deal'}
              aria-label={isSaved ? 'Remove from Saved' : 'Save Deal'}
              className={`min-w-[38px] min-h-[38px] rounded-xl border transition-all active:scale-95 flex items-center justify-center ${
                isSaved
                  ? 'bg-rose-500/15 text-rose-400 border-rose-500/35'
                  : 'bg-[#172034] text-slate-300 hover:text-white border-[#26334f] hover:border-slate-500'
              }`}
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-rose-400 text-rose-400' : ''}`} />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMenu(!showMenu);
                }}
                aria-label="Deal options"
                className="min-w-[38px] min-h-[38px] rounded-xl bg-[#172034] hover:bg-[#202c46] border border-[#26334f] hover:border-slate-500 text-slate-300 hover:text-white transition-all active:scale-95 flex items-center justify-center"
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {showMenu && (
                <div
                  className="absolute right-0 top-full mt-2 w-48 rounded-xl bg-[#0e1424] border border-[#273452] shadow-2xl py-1.5 z-30"
                  onClick={(e) => e.stopPropagation()}
                >
                  {onOpenAddToList && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        onOpenAddToList(deal);
                      }}
                      className="w-full px-3.5 py-2.5 text-left text-sm font-semibold text-slate-200 hover:text-white hover:bg-[#19233a] flex items-center gap-2.5 transition-colors"
                    >
                      <ListPlus className="w-4 h-4 text-sky-400" />
                      <span>Add to List</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setShowMenu(false);
                      onToggleSave?.(deal.id);
                    }}
                    className="w-full px-3.5 py-2.5 text-left text-sm font-semibold text-slate-200 hover:text-white hover:bg-[#19233a] flex items-center gap-2.5 transition-colors"
                  >
                    <Bookmark className="w-4 h-4 text-blue-400" />
                    <span>{isSaved ? 'Remove Saved' : 'Save Deal'}</span>
                  </button>

                  {onHideDeal && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        onHideDeal(deal);
                      }}
                      className="w-full px-3.5 py-2.5 text-left text-sm font-semibold text-slate-200 hover:text-white hover:bg-[#19233a] flex items-center gap-2.5 transition-colors"
                    >
                      <EyeOff className="w-4 h-4 text-amber-400" />
                      <span>Hide This Deal</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setShowMenu(false);
                      onReportDeal?.(deal);
                    }}
                    className="w-full px-3.5 py-2.5 text-left text-sm font-semibold text-rose-400 hover:text-rose-300 hover:bg-[#19233a] flex items-center gap-2.5 transition-colors"
                  >
                    <Flag className="w-4 h-4 text-rose-400" />
                    <span>Report Issue</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Row 2: Scannable High-Contrast Status Badges (No Green) */}
        <div className="flex flex-wrap items-center gap-1.5 mb-3">
          {expired ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-500/35 text-rose-200 text-xs font-bold">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Expired</span>
            </span>
          ) : (
            <>
              {isVerified && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-200 text-xs font-bold">
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-300" />
                  <span>Verified Today</span>
                </span>
              )}
              {isHot && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-200 text-xs font-bold">
                  <Flame className="w-3.5 h-3.5 text-amber-300" />
                  <span>{isVerifiedMoneyMaker(deal) ? 'Moneymaker' : 'Hot Deal'}</span>
                </span>
              )}
              <span
                title={truth.evidence.map((e) => `${e.present ? '✓' : '✗'} ${e.label}`).join('\n')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-bold ${
                  truth.score === null
                    ? 'bg-amber-500/15 border-amber-400/35 text-amber-200'
                    : truth.score >= 75
                      ? 'bg-sky-500/15 border-sky-400/30 text-sky-200'
                      : 'bg-[#1a243b] border-[#2d3e61] text-slate-200'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{truth.score === null ? 'Unverified' : `Truth ${truth.score}/100`}</span>
              </span>
              {isStackable && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-200 text-xs font-bold">
                  <Layers className="w-3.5 h-3.5 text-blue-300" />
                  <span>Stackable</span>
                </span>
              )}
              {hasFreeShipping && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1a243b] border border-[#2d3e61] text-slate-200 text-xs font-bold">
                  <Truck className="w-3.5 h-3.5 text-sky-300" />
                  <span>Free Shipping</span>
                </span>
              )}
            </>
          )}
        </div>

        {/* Row 3: Prominent Title & Muted Terms Description */}
        <h3 className="font-bold text-white text-lg sm:text-[19px] leading-snug group-hover:text-blue-300 transition-colors line-clamp-2 mb-2">
          {getDisplayTitle(deal)}
        </h3>

        <p className="text-sm text-slate-400 line-clamp-2 leading-relaxed mb-3">
          {getDisplayDescription(deal)}
        </p>

        {/* Restrictions/exclusions up front, not buried in details */}
        {pricing.restrictions.length > 0 && (
          <ul className="mb-3 space-y-1">
            {pricing.restrictions.slice(0, 3).map((r) => (
              <li key={r} className="flex items-start gap-1.5 text-xs text-amber-200/90">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-px" />
                <span>{r}</span>
              </li>
            ))}
          </ul>
        )}
        {pricing.portalWarning && (
          <div className="mb-3 p-2.5 rounded-lg bg-amber-950/50 border border-amber-500/40 text-xs text-amber-200 flex gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{pricing.portalWarning}</span>
          </div>
        )}
      </div>

      {/* Bottom Section: Bold Pricing, One-Click Copy & Shop, Community Verification */}
      <div className="pt-4 border-t border-[#1e283e] mt-1 space-y-3.5">
        {/* Price & Bold Discount Callout */}
        <div className="flex items-baseline justify-between gap-2 flex-wrap">
          <div className="flex items-baseline gap-2.5">
            {netUnverified ? (
              <span className="flex flex-col items-start gap-0.5">
                <span className="text-2xl sm:text-3xl font-black tracking-tight font-mono text-slate-400">
                  Not verified
                </span>
                <span className="text-xs text-slate-500 font-medium">
                  Offer has no expiry date on file — confirm before shopping.
                </span>
              </span>
            ) : hasPrice ? (
              <span
                className={`text-2xl sm:text-3xl font-black tracking-tight font-mono ${
                  expired ? 'text-slate-400 line-through' : 'text-white'
                }`}
              >
                {formatPrice(displayPrice)}
              </span>
            ) : (
              <span className="text-xl sm:text-2xl font-black text-white tracking-tight">
                {getDisplayDiscount(deal) || 'See Offer'}
              </span>
            )}
            {originalPrice !== undefined && hasPrice && originalPrice > displayPrice && (
              <span className="text-sm text-slate-400 line-through font-mono">
                {formatPrice(originalPrice)}
              </span>
            )}
          </div>

          {discountHighlight && !expired && (
            <span className="text-xs sm:text-sm font-black tracking-wide text-sky-200 bg-blue-600/20 border border-blue-400/35 px-3 py-1 rounded-lg">
              {discountHighlight}
            </span>
          )}
        </div>

        {/* Checkout-today vs delayed earn-back — FREE only at true $0 checkout */}
        {!expired && (
          <div className="text-xs font-semibold text-slate-300">{formatPayEarn(pricing)}</div>
        )}

        {/* Primary Action Bar: code copies inline; Shop goes shopping.
            No copy-code modal gate before shopping. */}
        <div className="flex items-center gap-2">
          {deal.code ? (
            <>
              <button
                id={`btn-copy-code-${deal.id}`}
                type="button"
                onClick={handleCopyAndShop}
                disabled={expired}
                className={`flex-1 min-h-[44px] px-3.5 py-2.5 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
                  copiedCode
                    ? 'bg-sky-500/20 border-sky-400/60 text-sky-100'
                    : expired
                      ? 'bg-[#151c2d] border-[#222c42] text-slate-500 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-500 border-blue-500 text-white shadow-md shadow-blue-950/50'
                }`}
                title={`Copy promo code ${deal.code}`}
              >
                {copiedCode ? (
                  <>
                    <Check className="w-4 h-4 text-sky-300 shrink-0" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 shrink-0" />
                    <span className="font-mono tracking-wide truncate">{deal.code}</span>
                  </>
                )}
              </button>

              <a
                href={merchantUrl}
                data-deal-id={deal.id}
                data-link-kind="merchant"
                data-affiliate={deal.outboundLinks?.[0]?.isAffiliateLink ? '1' : '0'}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  e.stopPropagation();
                  if (deal.code) void copyToClipboard(deal.code);
                }}
                className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#182238] hover:bg-[#22304f] border border-[#2d3d61] text-slate-100 text-sm font-bold flex items-center justify-center gap-1.5 shrink-0 transition-all active:scale-[0.98]"
                title={`Copy code and shop at ${deal.storeName}`}
              >
                <span>Shop</span>
                <ExternalLink className="w-4 h-4 text-sky-300" />
              </a>
            </>
          ) : (
            <>
              <a
                href={merchantUrl}
                data-deal-id={deal.id}
                data-link-kind="merchant"
                data-affiliate={deal.outboundLinks?.[0]?.isAffiliateLink ? '1' : '0'}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold tracking-wide transition-all active:scale-[0.98] flex items-center justify-center gap-2 shadow-md shadow-blue-950/50"
              >
                <span>Shop at {deal.storeName}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </a>

              <a
                href={merchantUrl}
                data-deal-id={deal.id}
                data-link-kind="merchant"
                data-affiliate={deal.outboundLinks?.[0]?.isAffiliateLink ? '1' : '0'}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label={`Open ${deal.storeName}`}
                title={`Shop at ${deal.storeName}`}
                className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#182238] hover:bg-[#22304f] border border-[#2d3d61] text-slate-100 text-sm font-bold flex items-center justify-center gap-1.5 shrink-0 transition-all active:scale-[0.98]"
              >
                <ExternalLink className="w-4 h-4 text-sky-300" />
              </a>
            </>
          )}
        </div>

        {/* Live Community Verification Bar */}
        <div className="pt-2.5 border-t border-[#1b2438] flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => handleQuickVote(e, 'works')}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg border font-semibold flex items-center gap-1.5 transition-all active:scale-95 ${
                localVote === 'works'
                  ? 'bg-sky-500/20 text-sky-200 border-sky-400/50'
                  : 'bg-[#141c2e] text-slate-300 hover:text-white border-[#24304a] hover:border-slate-500'
              }`}
              title="Confirm this deal worked for you"
            >
              <ThumbsUp className="w-3.5 h-3.5" />
              <span>Worked</span>
              {worksCount > 0 && (
                <span className="font-mono text-slate-400">{worksCount}</span>
              )}
            </button>

            <button
              type="button"
              onClick={(e) => handleQuickVote(e, 'doesnt_work')}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg border font-semibold flex items-center gap-1.5 transition-all active:scale-95 ${
                localVote === 'doesnt_work'
                  ? 'bg-rose-500/20 text-rose-200 border-rose-400/50'
                  : 'bg-[#141c2e] text-slate-400 hover:text-rose-200 border-[#24304a] hover:border-rose-500/40'
              }`}
              title="Flag as expired or not working"
            >
              <ThumbsDown className="w-3.5 h-3.5" />
              <span>Expired</span>
              {failedCount > 0 && (
                <span className="font-mono text-slate-500">{failedCount}</span>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleCardClick();
            }}
            className="text-xs font-bold text-blue-400 hover:text-blue-300 transition-colors whitespace-nowrap"
          >
            Details →
          </button>
        </div>
      </div>
      {shareOpen && (
        <ShareDealCard
          deal={deal}
          currency={currency}
          onClose={() => setShareOpen(false)}
          onNotify={onNotify}
        />
      )}
    </article>
  );
};

export const CouponCard = memo(CouponCardInner);
