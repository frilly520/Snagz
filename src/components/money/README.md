# Money batch (fix/money)

Share cards, referral onboarding, Deal of the Day, email capture, Buy Me a
Coffee placeholder, targeted alerts, real price history, freebie/penny
honesty. All client-side, $0, no new accounts/keys/services.

## Mount point (already wired in App.tsx — coordinator, keep these lines)

- `src/App.tsx` import + `<MoneyBatchMount … />` on the home tab (above
  `CleanHomeView`), and `deals={visibleAllDeals}` passed to
  `PriceDropAlertsDrawer`. Those are the only App.tsx changes.
- Share buttons in `CouponCard` / `DealDetailsModal` open
  `money/ShareDealCard`; `DealDetailsModal` also mounts
  `money/PriceHistory`.

## What Brice must supply

1. **Buy Me a Coffee URL** — none exists in the repo/history and none was
   invented. Paste the real URL into `BUY_ME_A_COFFEE_URL` in
   `money/config.ts`; the button renders only when it is set.
2. **Mailchimp env vars in Vercel** for email capture to actually store
   signups: `MAILCHIMP_API_KEY`, `MAILCHIMP_AUDIENCE_ID` (optional
   `MAILCHIMP_SERVER_PREFIX`) — see `server/api/subscribe.ts` header.
   Until then the form queues signups on the visitor's device only and
   says so; it never claims "subscribed". Queued signups auto-retry on
   the next visit once the endpoint works.

## Server gaps (flagged, not built — server/ was out of scope)

- **Price history endpoint**: `ObservationRepository.getHistoryForProduct`
  exists but no HTTP route exposes `price_observations`. The client
  already calls `GET /api/price-history?dealId=<id>` expecting
  `{ observations: [{ observed_at, observed_price, retailer_id, source }] }`
  and will light up when that route ships. Until then only
  provenance-carrying points + on-device observations show. Seed
  `priceAnalysis.history` points (no source) are deliberately not shown.
- **Push alerts**: watchlist alerts are on-device (checked on load,
  Notification API if permission granted). True push needs PWA install +
  a server sender; the drawer copy says exactly that.
- **Share attribution**: `?ref=` codes are captured first-touch in
  localStorage on the landing device. There is no server-side referral
  ledger or payout program, and the share card discloses that.

## Notes

- QR codes are generated in-bundle with the existing `@zxing/browser`
  dependency (lazy-loaded) — no external QR API.
- Referral links come from `server/referralLinks.ts` (single source of
  truth, shared with /free-money) with owner-payout disclosure + catches.
- Tests: `npx tsx --test src/components/money/money.test.ts`
