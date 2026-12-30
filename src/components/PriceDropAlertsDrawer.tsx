import React, { useEffect, useMemo, useState } from 'react';
import { 
  Bell, 
  X, 
  TrendingDown, 
  Tag, 
  ExternalLink, 
  Clock, 
  Sparkles, 
  ShieldCheck, 
  CheckCircle2 
} from 'lucide-react';
import { Deal, PriceDropCombinationAlert, SupportedCurrency } from '../types';
import { getDisplayTitle } from '../utils/seo';
import {
  WatchEntry,
  addWatch,
  loadWatchlist,
  matchWatchlist,
  notificationState,
  removeWatch,
  requestNotificationPermission,
} from './money/alerts';

interface PriceDropAlertsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  alerts: PriceDropCombinationAlert[];
  currency?: SupportedCurrency;
  onSelectDeal?: (dealId: string) => void;
  onDismissAlert?: (alertId: string) => void;
  /** Current live deals, matched against the on-device watchlist. */
  deals?: Deal[];
}

export const PriceDropAlertsDrawer: React.FC<PriceDropAlertsDrawerProps> = ({
  isOpen,
  onClose,
  alerts,
  currency = 'USD',
  onSelectDeal,
  onDismissAlert,
  deals = []
}) => {
  const [watchlist, setWatchlist] = useState<WatchEntry[]>(() => loadWatchlist());
  const [query, setQuery] = useState('');
  const [store, setStore] = useState('');
  const [target, setTarget] = useState('');
  const [formError, setFormError] = useState('');
  const [notifState, setNotifState] = useState(notificationState());

  useEffect(() => {
    if (isOpen) {
      setWatchlist(loadWatchlist());
      setNotifState(notificationState());
    }
  }, [isOpen]);

  const matches = useMemo(() => matchWatchlist(watchlist, deals), [watchlist, deals]);

  if (!isOpen) return null;

  const handleAddWatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) {
      setFormError('Enter what you are watching for (e.g. "Colgate toothpaste").');
      return;
    }
    const targetPrice = target.trim() ? Number(target) : undefined;
    if (targetPrice !== undefined && (!Number.isFinite(targetPrice) || targetPrice < 0)) {
      setFormError('Target price must be a number, e.g. 1.50 — or leave it blank for any price.');
      return;
    }
    setFormError('');
    setWatchlist(addWatch({ query, store: store || undefined, targetPrice }));
    setQuery('');
    setStore('');
    setTarget('');
  };

  const formatPrice = (val: number) => {
    const symbol = currency === 'CAD' ? 'C$' : currency === 'GBP' ? '£' : currency === 'EUR' ? '€' : '$';
    return `${symbol}${val.toFixed(2)}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div 
        id="price-drop-alerts-drawer"
        className="w-full max-w-md bg-[#0f1422] border-l border-[#222b3e] h-full flex flex-col shadow-2xl p-5 overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#222b3e] mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/30">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Price Drop + Coupon Alerts</h2>
              <p className="text-xs text-neutral-400">Combined effective discount triggers</p>
            </div>
          </div>
          <button
            id="btn-close-alerts-drawer"
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-[#1a2133] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Alerts List */}
        <div className="space-y-4 flex-1">
          {alerts.length === 0 ? (
            <div className="text-center py-8 text-neutral-500 text-sm">
              No price-drop triggers right now. Add a watch below and Snagz checks
              it against live deals every time you open the app.
            </div>
          ) : (
            alerts.map((alert) => (
              <div
                key={alert.id}
                onClick={() => onSelectDeal && onSelectDeal(alert.dealId)}
                className="group p-4 rounded-xl bg-[#0b0e17] hover:bg-[#141926] border border-[#222b3e] hover:border-blue-500/40 transition-all cursor-pointer shadow-lg"
              >
                {/* Alert Badge */}
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
                    <TrendingDown className="w-3 h-3" />
                    <span>Price Drop + Coupon Combo</span>
                  </span>
                  <span className="text-[11px] text-neutral-500 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>Active</span>
                  </span>
                  {onDismissAlert && (
                    <button
                      type="button"
                      title="Dismiss this alert"
                      aria-label="Dismiss this alert"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDismissAlert(alert.id);
                      }}
                      className="p-1 rounded-md text-neutral-500 hover:text-white hover:bg-[#1a2133] transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <h3 className="font-bold text-sm text-neutral-100 group-hover:text-blue-300 transition-colors mb-1.5">
                  {alert.productName}
                </h3>

                <p className="text-xs text-neutral-400 mb-3 leading-relaxed">
                  {alert.description}
                </p>

                {/* Price Journey Equation */}
                <div className="p-2.5 rounded-lg bg-[#07090f] border border-[#222b3e]/80 mb-3 text-xs font-mono space-y-1">
                  <div className="flex justify-between text-neutral-400">
                    <span>Was Previous:</span>
                    <span className="line-through">{formatPrice(alert.previousPrice)}</span>
                  </div>
                  <div className="flex justify-between text-neutral-300">
                    <span>New Sale Price:</span>
                    <span>{formatPrice(alert.newPrice)}</span>
                  </div>
                  {alert.couponCode && (
                    <div className="flex justify-between text-blue-400 font-semibold">
                      <span>Code {alert.couponCode}:</span>
                      <span>-{formatPrice(alert.couponSavings)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-blue-300 font-bold pt-1 border-t border-[#222b3e]">
                    <span>Effective Final:</span>
                    <span className="text-sm">{formatPrice(alert.effectivePrice)}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-[#222b3e]/60">
                  <span className="text-neutral-400 font-medium">{alert.storeName}</span>
                  <span className="text-blue-400 font-semibold flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Save {formatPrice(alert.totalSaved)}</span>
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* On-device watchlist (targeted alerts) */}
        <div className="mt-5 pt-4 border-t border-[#222b3e]">
          <h3 className="text-sm font-bold text-white">Your watchlist</h3>
          <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
            Saved on this device only. Snagz checks it against live deals when you
            open the app — this is not server push, so alerts cannot reach you
            while the app is closed. Installing Snagz to your home screen plus a
            future server would be needed for that.
          </p>

          <form onSubmit={handleAddWatch} className="mt-3 space-y-2">
            <label className="sr-only" htmlFor="watch-query">Watch for</label>
            <input
              id="watch-query"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Watch for… e.g. "laundry pods"'
              className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#0b101d] border border-[#263452] text-white text-sm placeholder-neutral-500 focus:outline-none focus:border-blue-500"
            />
            <div className="flex gap-2">
              <label className="sr-only" htmlFor="watch-store">Store (optional)</label>
              <input
                id="watch-store"
                type="text"
                value={store}
                onChange={(e) => setStore(e.target.value)}
                placeholder="Store (optional)"
                className="flex-1 min-w-0 min-h-[42px] px-3 py-2 rounded-xl bg-[#0b101d] border border-[#263452] text-white text-sm placeholder-neutral-500 focus:outline-none focus:border-blue-500"
              />
              <label className="sr-only" htmlFor="watch-target">Target true-net price (optional)</label>
              <input
                id="watch-target"
                type="text"
                inputMode="decimal"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="≤ $ target"
                className="w-28 min-h-[42px] px-3 py-2 rounded-xl bg-[#0b101d] border border-[#263452] text-white text-sm placeholder-neutral-500 focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold active:scale-[0.98] transition-all"
              >
                Watch
              </button>
            </div>
            {formError && <p className="text-xs text-rose-300">{formError}</p>}
          </form>

          {notifState === 'default' && (
            <button
              type="button"
              onClick={async () => setNotifState(await requestNotificationPermission())}
              className="mt-3 w-full min-h-[42px] px-4 py-2 rounded-xl bg-[#182238] hover:bg-[#22304f] border border-[#2d3d61] text-slate-100 text-sm font-bold active:scale-[0.98] transition-all"
            >
              Allow browser notifications for matches
            </button>
          )}
          {notifState === 'granted' && (
            <p className="mt-3 text-xs text-sky-300">
              Browser notifications are on — new matches notify you when Snagz loads.
            </p>
          )}
          {notifState === 'denied' && (
            <p className="mt-3 text-xs text-neutral-400">
              Browser notifications are blocked in your browser settings — matches
              will still show here in the drawer.
            </p>
          )}
          {notifState === 'unsupported' && (
            <p className="mt-3 text-xs text-neutral-400">
              This browser does not support notifications — matches show here in the drawer.
            </p>
          )}

          {watchlist.length > 0 && (
            <ul className="mt-3 space-y-2">
              {watchlist.map((watch) => {
                const watchMatches = matches.filter((m) => m.watch.id === watch.id);
                return (
                  <li key={watch.id} className="rounded-xl bg-[#0b0e17] border border-[#222b3e] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-neutral-100 truncate">
                        {watch.query}
                        {watch.store ? <span className="text-neutral-400"> · {watch.store}</span> : null}
                        {watch.targetPrice !== undefined ? (
                          <span className="text-neutral-400"> · ≤ {formatPrice(watch.targetPrice)}</span>
                        ) : null}
                      </span>
                      <button
                        type="button"
                        aria-label={`Stop watching ${watch.query}`}
                        onClick={() => setWatchlist(removeWatch(watch.id))}
                        className="p-1 rounded-md text-neutral-500 hover:text-white hover:bg-[#1a2133] transition-colors shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {watchMatches.length === 0 ? (
                      <p className="mt-1 text-xs text-neutral-500">No live match right now.</p>
                    ) : (
                      <ul className="mt-1.5 space-y-1">
                        {watchMatches.slice(0, 5).map((m) => (
                          <li key={`${m.watch.id}-${m.deal.id}`}>
                            <button
                              type="button"
                              onClick={() => onSelectDeal && onSelectDeal(m.deal.id)}
                              className="w-full text-left text-xs text-sky-300 hover:text-sky-200 leading-relaxed"
                            >
                              {m.deal.storeName}: {getDisplayTitle(m.deal)} — {formatPrice(m.net)} true net
                            </button>
                          </li>
                        ))}
                        {watchMatches.length > 5 && (
                          <li className="text-xs text-neutral-500">+{watchMatches.length - 5} more matches</li>
                        )}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer Note */}
        <div className="mt-4 pt-3 border-t border-[#222b3e] text-[11px] text-neutral-400 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <span>Server price-drop alerts above; your watchlist is checked on this device when Snagz loads.</span>
        </div>
      </div>
    </div>
  );
};
