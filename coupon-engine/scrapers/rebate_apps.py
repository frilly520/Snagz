"""Rebate app scrapers: Ibotta, Fetch Rewards, Shopkick, Checkout 51.

Reality note: Ibotta/Fetch/Shopkick offer catalogs live behind app logins —
there is no public offer feed. What IS public:
  - Checkout 51 publishes its weekly offer list on a public page.
  - Aggregator blogs (KCL/Hip2Save) post individual Ibotta/Fetch/Shopkick
    offers; those surface through the aggregators module tagged
    rebate_cashback, and this module also scans the aggregators' feeds
    specifically for rebate-app mentions so they land under the right source.
Every source here fails soft with a log line and [].
"""
from __future__ import annotations

import logging
import re
from typing import List

from bs4 import BeautifulSoup

from schema import CouponDeal
from parsers.fine_print import merge_into_deal
from parsers.normalizer import enrich_deal, extract_brand
from scrapers.base import SmartFetcher
from scrapers.aggregators import clean_html, detect_store, post_to_deal

log = logging.getLogger("coupon_engine.rebate_apps")

APP_SOURCES = {
    "ibotta": ("Ibotta Cash", r"ibotta"),
    "fetch": ("Fetch Points", r"fetch\s*(rewards|points)"),
    "shopkick": ("Shopkick Kicks", r"shopkick"),
    "checkout51": ("Cash Back", r"checkout\s*51"),
}


async def scrape_checkout51(fetcher: SmartFetcher, zip_code: str) -> List[CouponDeal]:
    """Checkout 51's public weekly offers page."""
    url = "https://www.checkout51.com/offers"
    text = await fetcher.get_text(url)
    if not text:
        log.info("checkout51: 0 deals (public offers page unreachable)")
        return []
    deals: List[CouponDeal] = []
    soup = BeautifulSoup(text, "lxml")
    # Offer cards are server-rendered: span.offer-name + span.offer-description
    # + span.cash-back-amount inside a shared card container.
    seen = set()
    for name_el in soup.select("span.offer-name"):
        name = " ".join(name_el.get_text(" ").split())
        if not name or name in seen:
            continue
        card = name_el
        amount = None
        desc = ""
        for _ in range(6):
            card = card.parent
            if card is None:
                break
            amt_el = card.select_one("span.cash-back-amount")
            if amt_el:
                m = re.search(r"(\d+(?:\.\d{1,2})?)", amt_el.get_text())
                if m:
                    amount = float(m.group(1))
                d_el = card.select_one("span.offer-description")
                if d_el:
                    desc = " ".join(d_el.get_text(" ").split())
                break
        if amount is None or amount <= 0:
            continue  # placeholder / zero-value card, not a real offer
        seen.add(name)
        title = f"{name} — ${amount:.2f} cash back (Checkout 51)"
        deal = CouponDeal(store="Other", source="checkout51", title=title[:300],
                          deal_type="rebate_cashback", zip_code=zip_code,
                          source_url=url, brand=extract_brand(name),
                          reward_type="Cash Back", reward_earned=amount,
                          fine_print=desc[:500])
        deals.append(enrich_deal(deal))
    log.info("checkout51: %d real offers parsed from public page", len(deals))
    return deals


async def _scan_aggregator_feeds_for_apps(fetcher: SmartFetcher,
                                          zip_code: str) -> List[CouponDeal]:
    """Aggregator posts that specifically name a rebate app become deals
    under that app's source (they describe real, current offers)."""
    from scrapers.aggregators import _kcl_site_posts, _rss_or_wp
    deals: List[CouponDeal] = []
    post_batches: List[List[dict]] = []
    try:
        post_batches.append(await _rss_or_wp(fetcher, "https://hip2save.com",
                                             "/feed/"))
    except Exception as e:
        log.warning("rebate feed scan failed for hip2save: %s", e)
    try:
        # KCL's wp-json/RSS are dead; its dated deal posts come from the
        # homepage/hub scrape instead (KCL posts Ibotta offers often).
        post_batches.append(await _kcl_site_posts(fetcher))
    except Exception as e:
        log.warning("rebate feed scan failed for KCL site posts: %s", e)
    for posts in post_batches:
        for p in posts:
            blob = f"{p['title']} {clean_html(p['summary'])}".lower()
            for source, (reward_type, pat) in APP_SOURCES.items():
                if source == "checkout51":
                    continue
                if re.search(pat, blob):
                    d = post_to_deal(p["title"], p["summary"], p["link"],
                                     "krazy_coupon_lady", zip_code)
                    if d:
                        d = d.model_copy(update={
                            "source": source, "deal_type": "rebate_cashback",
                            "reward_type": reward_type,
                            "store": detect_store(blob) if detect_store(blob) != "Online" else d.store})
                        if d.reward_earned == 0 and d.off_amount:
                            d.reward_earned = d.off_amount
                        deals.append(enrich_deal(d))
                    break
    log.info("rebate_apps feed scan: %d app-specific offers", len(deals))
    return deals


async def scrape_ibotta(fetcher: SmartFetcher, zip_code: str) -> List[CouponDeal]:
    # Ibotta's catalog is app/login-gated; no public feed exists. We still
    # probe the public rebates landing page in case structured data appears.
    text = await fetcher.get_text("https://ibotta.com/rebates")
    if text and "offer" in text.lower():
        log.info("ibotta: landing page reachable but catalog is login-gated; "
                 "app offers arrive via aggregator scan")
    else:
        log.info("ibotta: 0 direct deals (catalog is app/login-gated)")
    return []


async def scrape_fetch(fetcher: SmartFetcher, zip_code: str) -> List[CouponDeal]:
    log.info("fetch: 0 direct deals (Fetch offers are app-only; no public feed)")
    return []


async def scrape_shopkick(fetcher: SmartFetcher, zip_code: str) -> List[CouponDeal]:
    log.info("shopkick: 0 direct deals (Shopkick offers are app-only; no public feed)")
    return []


async def scrape_all(fetcher: SmartFetcher, zip_code: str) -> List[CouponDeal]:
    out: List[CouponDeal] = []
    for fn in (scrape_checkout51, scrape_ibotta, scrape_fetch, scrape_shopkick):
        try:
            out.extend(await fn(fetcher, zip_code))
        except Exception as e:
            log.warning("%s failed: %s", fn.__name__, e)
    try:
        out.extend(await _scan_aggregator_feeds_for_apps(fetcher, zip_code))
    except Exception as e:
        log.warning("rebate feed scan failed: %s", e)
    return out
