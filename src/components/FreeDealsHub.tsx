import React, { useState } from 'react';
import { Gift, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { Deal, SupportedCurrency } from '../types';
import { CouponCard } from './CouponCard';
import { getDealNetPrice } from '../utils/seo';

interface FreeDealsHubProps {
  deals: Deal[];
  savedDealIds: Set<string>;
  currency?: SupportedCurrency;
  onToggleSave: (dealId: string) => void;
  onOpenDetails: (deal: Deal) => void;
  onOpenAddToList: (deal: Deal) => void;
  onVote: (dealId: string, type: 'works' | 'doesnt_work') => void;
  onHideDeal?: (deal: Deal) => void;
  onReportDeal?: (deal: Deal) => void;
  onTriggerConfirmation?: (deal: Deal) => void;
  onNotify?: (message: string) => void;
}

export const FreeDealsHub: React.FC<FreeDealsHubProps> = ({
  deals,
  savedDealIds,
  currency = 'USD',
  onToggleSave,
  onOpenDetails,
  onOpenAddToList,
  onVote,
  onHideDeal,
  onReportDeal,
  onTriggerConfirmation,
  onNotify
}) => {
  const [selectedType, setSelectedType] = useState<string>('ALL');

  const categories = [
    { id: 'ALL', label: 'All Free Offers' },
    { id: '$0_FREE', label: '$0 100% Free' },
    { id: 'FREE_WITH_PURCHASE', label: 'Free w/ Purchase' },
    { id: 'FREE_TRIAL', label: 'Free Trials' },
    { id: 'FREE_SAMPLE', label: 'Free Samples' },
    { id: 'FREE_SHIPPING', label: 'Free Shipping' },
    { id: 'NEARLY_FREE', label: 'Under $1' }
  ];

  // "$0 100% Free" means a net of exactly $0.00 — a $0.01 deal mis-tagged
  // $0_FREE (e.g. a "Free S&H" sale) must never show up under it, in the
  // ALL view or in its own tab. Other classifications (free shipping,
  // samples, trials) are about the offer type, not a $0 net, so they keep
  // the classification-only rule.
  const filteredDeals = deals.filter((d) => {
    if (d.freeClassification === 'NOT_FREE') return false;
    if (d.freeClassification === '$0_FREE' && getDealNetPrice(d) !== 0) return false;
    if (selectedType === 'ALL') return true;
    return d.freeClassification === selectedType;
  });

  return (
    <div id="free-deals-hub" className="space-y-6">
      {/* Header Banner */}
      <div className="snagz-card rounded-2xl p-6 sm:p-7">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-sky-300 mb-2">
            <Gift className="w-4 h-4 text-sky-400" />
            <span>Verified $0 &amp; Free Offers</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Freebies, Samples &amp; $0 Promotions
          </h1>
          <p className="text-sm sm:text-base text-slate-300 mt-1.5 leading-relaxed">
            Every offer is classified clearly so true <strong className="text-white">$0 Free</strong> deals stay separate from Free-with-Purchase and Free Trials.
          </p>

          <div className="flex flex-wrap items-center gap-4 mt-4 text-sm text-slate-300">
            <span className="flex items-center gap-1.5 font-semibold">
              <ShieldCheck className="w-4 h-4 text-sky-400" />
              <span>Zero-Scam Policy</span>
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-sky-400" />
              <span>{filteredDeals.length} active offers</span>
            </span>
          </div>
        </div>
      </div>

      {/* Sticky Classification Filters Pill Bar */}
      <div className="sticky top-[112px] md:top-[122px] z-20 -mx-4 px-4 sm:mx-0 sm:px-0 py-2.5 bg-[#090c14]/95 backdrop-blur-md border-b border-[#1c253a]">
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
          {categories.map((cat) => {
            const isActive = selectedType === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedType(cat.id)}
                className={`min-h-[38px] px-4 py-1.5 rounded-xl text-sm font-bold whitespace-nowrap transition-all active:scale-95 shrink-0 ${
                  isActive
                    ? 'bg-blue-600 text-white border border-blue-500 shadow-sm'
                    : 'bg-[#121829] text-slate-200 hover:text-white border border-[#24304a]'
                }`}
              >
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Deals Grid */}
      {filteredDeals.length === 0 ? (
        <div className="p-10 sm:p-12 text-center rounded-2xl bg-[#111726] border border-[#222d44]">
          <Gift className="w-11 h-11 text-slate-500 mx-auto mb-3" />
          <h3 className="font-bold text-white text-lg">No active offers in this category right now</h3>
          <p className="text-sm text-slate-400 mt-1 mb-4">
            Switch back to All Free Offers to see every active zero-cost promotion.
          </p>
          {selectedType !== 'ALL' && (
            <button
              type="button"
              onClick={() => setSelectedType('ALL')}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold transition-colors"
            >
              Show All Free Offers
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {filteredDeals.map((deal) => (
            <CouponCard
              key={deal.id}
              deal={deal}
              currency={currency}
              isSaved={savedDealIds.has(deal.id)}
              onToggleSave={onToggleSave}
              onOpenDetails={onOpenDetails}
              onOpenAddToList={onOpenAddToList}
              onVote={onVote}
              onHideDeal={onHideDeal}
              onReportDeal={onReportDeal}
              onTriggerConfirmation={onTriggerConfirmation}
              onNotify={onNotify}
            />
          ))}
        </div>
      )}
    </div>
  );
};
