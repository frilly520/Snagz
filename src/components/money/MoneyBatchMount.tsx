import React, { useEffect, useRef } from 'react';
import { Deal, SupportedCurrency } from '../../types';
import { DealOfTheDay } from './DealOfTheDay';
import { EmailCapture } from './EmailCapture';
import { ReferralOnboarding } from './ReferralOnboarding';
import { loadWatchlist, matchWatchlist, notifyNewMatches } from './alerts';
import { captureIncomingRef } from './share';

interface MoneyBatchMountProps {
  /** Full live deal set (visibleAllDeals in App). */
  deals: Deal[];
  isLoading?: boolean;
  currency?: SupportedCurrency;
  onOpenDetails?: (deal: Deal) => void;
  onNotify?: (message: string) => void;
}

/**
 * THE single mount point for the money batch (coordinator: this is the
 * only App.tsx addition needed, on the home tab):
 *
 *   import { MoneyBatchMount } from './components/money/MoneyBatchMount';
 *   <MoneyBatchMount deals={visibleAllDeals} isLoading={isLoadingAllDeals}
 *     currency={currency} onOpenDetails={(d) => setSelectedDealForDetails(d)}
 *     onNotify={showActionToast} />
 *
 * Renders Deal of the Day + email capture (+ Buy Me a Coffee when its URL
 * is configured), first-run referral onboarding, captures incoming ?ref=
 * attribution, and checks the on-device watchlist against live deals on
 * load (browser notification only if permission was already granted).
 */
export const MoneyBatchMount: React.FC<MoneyBatchMountProps> = ({
  deals,
  isLoading = false,
  currency = 'USD',
  onOpenDetails,
  onNotify,
}) => {
  const checkedRef = useRef(false);

  useEffect(() => {
    captureIncomingRef();
  }, []);

  useEffect(() => {
    if (checkedRef.current || deals.length === 0) return;
    checkedRef.current = true;
    const watchlist = loadWatchlist();
    if (watchlist.length === 0) return;
    const matches = matchWatchlist(watchlist, deals);
    if (matches.length === 0) return;
    const notified = notifyNewMatches(matches);
    if (notified.length > 0) {
      onNotify?.(
        `${notified.length} watchlist match${notified.length === 1 ? '' : 'es'} — open the bell to see ${notified.length === 1 ? 'it' : 'them'}`
      );
    }
  }, [deals, onNotify]);

  return (
    <>
      <ReferralOnboarding />
      <DealOfTheDay
        deals={deals}
        isLoading={isLoading}
        currency={currency}
        onOpenDetails={onOpenDetails}
        onNotify={onNotify}
      />
      <EmailCapture />
    </>
  );
};
