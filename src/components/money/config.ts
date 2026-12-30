// Money-batch configuration — the ONE place owner-supplied money links go.

/**
 * Buy Me a Coffee URL.
 *
 * TODO(Brice): paste your real Buy Me a Coffee page URL here, e.g.
 * 'https://buymeacoffee.com/yourname'. No URL was found anywhere in the
 * repo or its history, and we never invent a username — while this is
 * empty the button simply does not render.
 */
export const BUY_ME_A_COFFEE_URL = '';

export const MONEY_STORAGE_KEYS = {
  refCode: 'snagz-ref-code',
  referredBy: 'snagz-referred-by',
  onboardingDone: 'snagz-onboarding-done-v1',
  emailQueue: 'snagz-email-queue-v1',
  watchlist: 'snagz-watchlist-v1',
  notifiedAlerts: 'snagz-notified-alerts-v1',
  priceObservations: 'snagz-price-observations-v1',
} as const;

export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJson(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
