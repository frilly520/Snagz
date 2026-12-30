// server/referralLinks.ts — Snagz /free-money referral hub.
// ONE config for every referral link on the site. All five links below are
// the owner's real referral links, supplied by him on 2026-11-30.
// Payouts are the standard published amounts, checked 2026-11-30 —
// Rakuten $30 (not $60), TopCashback $10, Ibotta $10, Capital One Shopping
// $80 if targeted, Fetch typically 2,000 points (~$2). The catch / wait
// time is shown next to each one on the page; nothing here promises
// instant cash.

export interface ReferralLink {
  id: string;
  name: string;
  url: string;
  code?: string;
  /** What the referrer (Snagz owner) gets, in plain words. */
  payout: string;
  /** What the friend gets. */
  friendGets: string;
  /** The catch, in plain words. */
  catch: string;
  blurb: string;
  /** These ARE monetized referral links — always true, never hidden. */
  isAffiliateLink: true;
  affiliateNetwork: 'referral';
  disclosure: string;
}

export const REFERRAL_CHECKED_AT = '2026-11-30';
export const REFERRAL_DISCLOSURE =
  'Referral link: Snagz (the site owner) may earn the referral payout listed when you sign up through this link, at no extra cost to you. Amounts were checked 2026-11-30 and can change — check the program terms on the signup page.';

export const REFERRAL_LINKS: ReferralLink[] = [
  {
    id: 'rakuten',
    name: 'Rakuten',
    url: 'https://www.rakuten.com/ALDAYB4',
    payout: '$30',
    friendGets: '$30 after they spend $30+ within 90 days',
    catch: 'Pays quarterly, 1–3 months after the purchase clears. Friend must spend $30+ in 90 days.',
    blurb: 'Cash back at 3,500+ stores. The fastest referral dollar on this page.',
    isAffiliateLink: true,
    affiliateNetwork: 'referral',
    disclosure: REFERRAL_DISCLOSURE,
  },
  {
    id: 'capital-one-shopping',
    name: 'Capital One Shopping',
    url: 'https://capitaloneshopping.com/r/70628182-469a-4a55-af80-44fee48d64f3',
    payout: '$80',
    friendGets: '$80',
    catch: 'Targeted offer — not every account can refer. Friend must install the browser extension within 7 days of signing up and keep it installed for 90 days. Bonus posts within 30 days after that, so 90–120 days total. Paid as gift cards, not cash.',
    blurb: 'Browser extension that finds coupon codes and compares prices. The biggest payout here — and the slowest.',
    isAffiliateLink: true,
    affiliateNetwork: 'referral',
    disclosure: REFERRAL_DISCLOSURE,
  },
  {
    id: 'ibotta',
    name: 'Ibotta',
    url: 'https://ibotta.com/r/tzbfgwy',
    code: 'TZBFGWY',
    payout: '$10 per friend',
    friendGets: '$10 after their first qualifying offer',
    catch: 'Friend must redeem a qualifying brand offer. $20 minimum to cash out.',
    blurb: 'Cash back on groceries and everyday purchases — scan the receipt, get the money.',
    isAffiliateLink: true,
    affiliateNetwork: 'referral',
    disclosure: REFERRAL_DISCLOSURE,
  },
  {
    id: 'topcashback',
    name: 'TopCashback',
    url: 'https://www.topcashback.com/ref/member542408592547',
    payout: '$10',
    friendGets: '$10 sign-up bonus',
    catch: 'Paid when the friend earns $10 in cash back in their first year. The $15 you may see elsewhere is a friend sign-up promo, not the standard referral.',
    blurb: 'Cash back at thousands of stores, often the highest rates on the same purchase.',
    isAffiliateLink: true,
    affiliateNetwork: 'referral',
    disclosure: REFERRAL_DISCLOSURE,
  },
  {
    id: 'fetch',
    name: 'Fetch',
    url: 'https://referral.fetch.com/vvv3/referralsocialpostsnap?code=8MXB5R',
    code: '8MXB5R',
    payout: '2,000 points (~$2)',
    friendGets: '2,000 points (~$2) after their first receipt',
    catch: 'Points redeem for gift cards, not cash. Code must be entered before the first receipt is scanned.',
    blurb: 'Snap a photo of any receipt, earn points. The smallest payout here, but the easiest to earn.',
  
    isAffiliateLink: true,
    affiliateNetwork: 'referral',
    disclosure: REFERRAL_DISCLOSURE,
  },
];
