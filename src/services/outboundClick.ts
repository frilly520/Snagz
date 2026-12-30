/**
 * Outbound-click beacon client hook.
 *
 * UI wiring (coordinator / UI slices): either call
 *   trackOutboundClick(deal, link)
 * from an outbound anchor's onClick, or call
 *   installOutboundClickBeacon()
 * once at app start — it delegates clicks on anchors carrying
 * data-deal-id (and optional data-link-kind / data-affiliate="1").
 * Uses navigator.sendBeacon when available so navigation is never
 * blocked; falls back to fetch keepalive. No PII is sent.
 */
import type { Deal } from '../types';

export interface OutboundClickPayload {
  dealId: string;
  url: string;
  kind: string;
  isAffiliateLink: boolean;
}

export function trackOutboundClick(
  deal: Pick<Deal, 'id'> | string,
  link: { url: string; kind?: string; isAffiliateLink?: boolean }
): void {
  if (typeof window === 'undefined' || !link?.url) return;
  const payload: OutboundClickPayload = {
    dealId: typeof deal === 'string' ? deal : deal.id,
    url: link.url,
    kind: link.kind || 'merchant',
    isAffiliateLink: !!link.isAffiliateLink,
  };
  try {
    const body = JSON.stringify(payload);
    if (navigator.sendBeacon) {
      navigator.sendBeacon('/api/outbound-click', new Blob([body], { type: 'application/json' }));
      return;
    }
    void fetch('/api/outbound-click', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Beacon failure must never block the outbound click.
  }
}

let installed = false;
export function installOutboundClickBeacon(): void {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  document.addEventListener('click', (ev) => {
    const anchor = (ev.target as HTMLElement)?.closest?.('a[data-deal-id]') as HTMLAnchorElement | null;
    if (!anchor?.href) return;
    trackOutboundClick(anchor.getAttribute('data-deal-id') || 'unknown', {
      url: anchor.href,
      kind: anchor.getAttribute('data-link-kind') || 'merchant',
      isAffiliateLink: anchor.getAttribute('data-affiliate') === '1',
    });
  });
}
