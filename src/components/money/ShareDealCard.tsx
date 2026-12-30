import React, { useMemo, useState } from 'react';
import { Check, Copy, Share2, X } from 'lucide-react';
import { Deal, SupportedCurrency } from '../../types';
import {
  copyToClipboard,
  formatExpirationShort,
  getDisplayNetPrice,
  getDisplayTitle,
  hasLiveExpiry,
} from '../../utils/seo';
import { QrCode } from './QrCode';
import { buildAttributedShareUrl, buildShareText, getOrCreateRefCode } from './share';

interface ShareDealCardProps {
  deal: Deal | null;
  currency?: SupportedCurrency;
  onClose: () => void;
  onNotify?: (message: string) => void;
}

/**
 * Shareable deal card: attributed link (?dealId=&ref=), QR code generated
 * on-device, Web Share API with copy-link fallback. Attribution is honest:
 * the ref code only records that a share brought someone here — there is
 * no payout/rewards program behind it, and the card says that.
 */
export const ShareDealCard: React.FC<ShareDealCardProps> = ({
  deal,
  currency = 'USD',
  onClose,
  onNotify,
}) => {
  const [copied, setCopied] = useState<'link' | 'text' | null>(null);
  const symbol = currency === 'CAD' ? 'C$' : currency === 'GBP' ? '£' : currency === 'EUR' ? '€' : '$';

  const { url, text } = useMemo(() => {
    if (!deal) return { url: '', text: '' };
    const shareUrl = buildAttributedShareUrl(deal.id, getOrCreateRefCode());
    return { url: shareUrl, text: buildShareText(deal, shareUrl, symbol) };
  }, [deal, symbol]);

  if (!deal) return null;

  const net = getDisplayNetPrice(deal);
  const live = hasLiveExpiry(deal);
  const priceLine =
    net !== undefined
      ? net < 0 && live
        ? `FREE + ${symbol}${Math.abs(net).toFixed(2)} back`
        : net === 0 && live
          ? `${symbol}0.00 FREE`
          : `${symbol}${net.toFixed(2)}`
      : deal.discountDisplay || 'See offer';
  const expiry = formatExpirationShort(deal.expiration?.expirationDate, deal.expiration?.label);
  const canWebShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const flash = (kind: 'link' | 'text') => {
    setCopied(kind);
    setTimeout(() => setCopied(null), 2200);
  };

  const handleWebShare = async () => {
    try {
      await navigator.share({ title: `${deal.storeName}: ${getDisplayTitle(deal)}`, text, url });
    } catch {
      // User dismissed the share sheet — not an error, do nothing.
    }
  };

  const handleCopy = async (kind: 'link' | 'text') => {
    const ok = await copyToClipboard(kind === 'link' ? url : text);
    if (ok) {
      flash(kind);
      onNotify?.(kind === 'link' ? 'Share link copied' : 'Deal summary copied');
    } else {
      onNotify?.('Copy failed — long-press the link to copy it manually');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Share ${getDisplayTitle(deal)}`}
      onClick={(e) => { e.stopPropagation(); onClose(); }}
    >
      <div
        className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-[#0f1422] border border-[#26334f] p-5 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <h2 className="text-base font-black text-white">Share this deal</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share card"
            className="min-w-[38px] min-h-[38px] rounded-xl bg-[#182238] border border-[#2d3d61] text-slate-300 hover:text-white flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* The card itself */}
        <div className="rounded-2xl bg-gradient-to-br from-[#12203d] to-[#0a0d14] border border-blue-500/40 p-4 flex gap-4">
          <div className="flex-1 min-w-0">
            <div className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
              {deal.storeName}
            </div>
            <div className="font-bold text-white leading-snug mt-1 line-clamp-3">
              {getDisplayTitle(deal)}
            </div>
            <div className="mt-2 flex items-baseline gap-2 flex-wrap">
              <span className="text-2xl font-black font-mono text-white">{priceLine}</span>
              {deal.originalPrice !== undefined && net !== undefined && deal.originalPrice > net && (
                <span className="text-sm text-slate-400 line-through font-mono">
                  {symbol}{deal.originalPrice.toFixed(2)}
                </span>
              )}
            </div>
            {deal.code && (
              <div className="mt-1 text-sm text-slate-300">
                Code: <span className="font-mono font-bold text-sky-200">{deal.code}</span>
              </div>
            )}
            {expiry && <div className="mt-1 text-xs text-slate-400">{expiry}</div>}
            <div className="mt-3 text-[11px] font-bold tracking-wide text-slate-400">
              SNAGZ — Find it. Save it. Snag it.
            </div>
          </div>
          <div className="shrink-0 flex flex-col items-center gap-1">
            <QrCode value={url} size={112} label={`QR code linking to this ${deal.storeName} deal on Snagz`} />
            <span className="text-[10px] text-slate-400 font-semibold">Scan for deal</span>
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-[#0b0e17] border border-[#222b3e] px-3 py-2.5 text-xs font-mono text-sky-200 break-all select-all">
          {url}
        </div>

        <div className="mt-4 flex flex-col sm:flex-row gap-2">
          {canWebShare && (
            <button
              type="button"
              onClick={handleWebShare}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
            >
              <Share2 className="w-4 h-4" /> Share…
            </button>
          )}
          <button
            type="button"
            onClick={() => handleCopy('link')}
            className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#182238] hover:bg-[#22304f] border border-[#2d3d61] text-slate-100 text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
          >
            {copied === 'link' ? <Check className="w-4 h-4 text-sky-300" /> : <Copy className="w-4 h-4" />}
            {copied === 'link' ? 'Link copied' : 'Copy link'}
          </button>
          <button
            type="button"
            onClick={() => handleCopy('text')}
            className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#182238] hover:bg-[#22304f] border border-[#2d3d61] text-slate-100 text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
          >
            {copied === 'text' ? <Check className="w-4 h-4 text-sky-300" /> : <Copy className="w-4 h-4" />}
            {copied === 'text' ? 'Copied' : 'Copy summary'}
          </button>
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
          The link carries your anonymous ref code so Snagz can tell a share brought
          someone here. There&rsquo;s no payout or rewards program behind it — sharing
          doesn&rsquo;t earn you money. Prices and availability can change; verify at
          the store before buying.
        </p>
      </div>
    </div>
  );
};
