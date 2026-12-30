import { Deal } from '../../types';
import { getDisplayNetPrice, getDisplayTitle, isDealExpiredNow } from '../../utils/seo';
import { MONEY_STORAGE_KEYS, readJson, writeJson } from './config';

export interface WatchEntry {
  id: string;
  /** Keyword(s) matched against title/store/category. */
  query: string;
  store?: string;
  /** Alert when a matching live deal's true net is at or below this. */
  targetPrice?: number;
  createdAt: string;
}

export interface WatchMatch {
  watch: WatchEntry;
  deal: Deal;
  net: number;
}

export function loadWatchlist(): WatchEntry[] {
  const list = readJson<WatchEntry[]>(MONEY_STORAGE_KEYS.watchlist, []);
  return Array.isArray(list) ? list.filter((w) => w && typeof w.query === 'string' && w.query.trim()) : [];
}

export function saveWatchlist(list: WatchEntry[]): void {
  writeJson(MONEY_STORAGE_KEYS.watchlist, list);
}

export function addWatch(entry: Omit<WatchEntry, 'id' | 'createdAt'>): WatchEntry[] {
  const list = loadWatchlist();
  const watch: WatchEntry = {
    ...entry,
    query: entry.query.trim(),
    store: entry.store?.trim() || undefined,
    id: `watch-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  };
  const next = [watch, ...list];
  saveWatchlist(next);
  return next;
}

export function removeWatch(id: string): WatchEntry[] {
  const next = loadWatchlist().filter((w) => w.id !== id);
  saveWatchlist(next);
  return next;
}

/**
 * Match the device watchlist against the current live deal set.
 * Expired deals never match; a target price only matches a displayable
 * true-net price (unverified dateless $0 nets don't trigger alerts).
 */
export function matchWatchlist(watchlist: WatchEntry[], deals: Deal[]): WatchMatch[] {
  const matches: WatchMatch[] = [];
  for (const watch of watchlist) {
    const tokens = watch.query.toLowerCase().split(/\s+/).filter(Boolean);
    for (const deal of deals) {
      if (isDealExpiredNow(deal)) continue;
      if (watch.store && !deal.storeName.toLowerCase().includes(watch.store.toLowerCase())) continue;
      const haystack = `${getDisplayTitle(deal)} ${deal.storeName} ${deal.category || ''} ${deal.brand || ''}`.toLowerCase();
      if (!tokens.every((t) => haystack.includes(t))) continue;
      const net = deal.savingsRecipe?.trueNetCost ?? getDisplayNetPrice(deal);
      if (net === undefined || !Number.isFinite(net)) continue;
      if (watch.targetPrice !== undefined && net > watch.targetPrice) continue;
      matches.push({ watch, deal, net });
    }
  }
  return matches.sort((a, b) => a.net - b.net);
}

function notifiedKeys(): Set<string> {
  return new Set(readJson<string[]>(MONEY_STORAGE_KEYS.notifiedAlerts, []));
}

/**
 * Fire browser notifications for NEW watchlist matches — only when the
 * user has already granted Notification permission. This is on-device
 * only: it runs when Snagz is opened/loaded, it is NOT server push.
 * Returns the matches that were newly notified (deduped per
 * watch+deal+price so reloads don't re-spam).
 */
export function notifyNewMatches(matches: WatchMatch[]): WatchMatch[] {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return [];
  const seen = notifiedKeys();
  const fresh: WatchMatch[] = [];
  for (const match of matches) {
    const key = `${match.watch.id}:${match.deal.id}:${match.net.toFixed(2)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    fresh.push(match);
    try {
      new Notification(`Snagz alert: ${match.watch.query}`, {
        body: `${match.deal.storeName} — ${getDisplayTitle(match.deal)} at $${match.net.toFixed(2)} true net. Verify before buying.`,
        tag: key,
      });
    } catch {
      // Notification constructor can throw on some mobile browsers
      // (requires service worker) — the in-app drawer still shows it.
    }
  }
  if (fresh.length > 0) writeJson(MONEY_STORAGE_KEYS.notifiedAlerts, [...seen].slice(-200));
  return fresh;
}

export type NotificationState = 'unsupported' | 'default' | 'granted' | 'denied';

export function notificationState(): NotificationState {
  if (typeof Notification === 'undefined') return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationState> {
  if (typeof Notification === 'undefined') return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}
