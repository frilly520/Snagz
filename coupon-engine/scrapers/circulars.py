"""Flipp weekly circular fetcher.

Flipp powers most North-American grocery/drug weekly ads. Its public
flyerkit endpoints serve publication + item JSON by postal code:
  GET https://dam.flippenterprise.net/flyerkit/publications?locale=en&postal_code={zip}
  GET https://dam.flippenterprise.net/flyerkit/publications/{id}/products?locale=en
Older consumer endpoints under flyers-ng.flippback.com are tried as fallback.
Anything unreachable returns [] with a log line.
"""
from __future__ import annotations

import logging
import os
from typing import Any, List, Optional

from schema import CouponDeal
from parsers.fine_print import merge_into_deal
from parsers.normalizer import enrich_deal, extract_brand
from scrapers.base import SmartFetcher

log = logging.getLogger("coupon_engine.circulars")

MERCHANT_STORE = {
    "cvs": "CVS", "walgreens": "Walgreens", "target": "Target",
    "walmart": "Walmart", "kroger": "Kroger", "hy-vee": "Other",
    "hyvee": "Other", "fareway": "Other", "aldi": "Other",
    "dollar general": "Dollar General", "dollar tree": "Dollar Tree",
    "family dollar": "Other", "rite aid": "Other", "meijer": "Other",
    "safeway": "Other", "albertsons": "Other", "publix": "Other",
}


def _store_for(name: str) -> str:
    low = (name or "").lower()
    for key, store in MERCHANT_STORE.items():
        if key in low:
            return store
    return "Other"


def _items_from_publication(pub: dict) -> List[dict]:
    items = []
    for key in ("items", "products", "flyer_items"):
        v = pub.get(key)
        if isinstance(v, list):
            items.extend([i for i in v if isinstance(i, dict)])
    return items


async def _fetch_publications(fetcher: SmartFetcher, zip_code: str) -> List[dict]:
    # Flipp's flyerkit API requires the access_token flipp.com's own web
    # app uses. The token is NOT published in flipp.com's page config
    # (verified 2026-12-07: homepage HTML + __NEXT_DATA__ carry no token),
    # so it can only come from a real browser session (dev tools ->
    # flyerkit request). Set FLIPP_ACCESS_TOKEN in .env to enable Flipp;
    # without it the endpoints 404/422 and this source stays at 0.
    token = os.getenv("FLIPP_ACCESS_TOKEN") or None
    extra = {"access_token": token} if token else {}
    candidates = [
        ("https://dam.flippenterprise.net/flyerkit/publications",
         {"locale": "en", "postal_code": zip_code, **extra}),
        ("https://flyers-ng.flippback.com/publications",
         {"locale": "en", "postal_code": zip_code, **extra}),
        ("https://dam.flippenterprise.net/flyerkit/publications/national",
         {"locale": "en", "postal_code": zip_code, **extra}),
    ]
    if not token:
        log.info("flipp: FLIPP_ACCESS_TOKEN not set — flyerkit requires "
                 "the token flipp.com's web app uses (not anonymously "
                 "published); attempting unauthenticated endpoints anyway")
    for url, params in candidates:
        data = await fetcher.get_json(url, params=params)
        if isinstance(data, list) and data:
            log.info("flipp: %d publications from %s", len(data), url)
            return [p for p in data if isinstance(p, dict)]
        if isinstance(data, dict) and "access_token" in str(data.get("message", "")):
            log.info("flipp: flyerkit endpoint requires an access_token "
                     "(the token flipp.com's own web app uses); no public "
                     "unauthenticated item feed available")
            return []
        if isinstance(data, dict):
            for key in ("publications", "flyers", "data", "results"):
                v = data.get(key)
                if isinstance(v, list) and v:
                    log.info("flipp: %d publications from %s", len(v), url)
                    return [p for p in v if isinstance(p, dict)]
    log.info("flipp: no publications returned for zip %s", zip_code)
    return []


async def scrape_flipp(fetcher: SmartFetcher, zip_code: str,
                       max_publications: int = 12,
                       max_items_per_pub: int = 60) -> List[CouponDeal]:
    pubs = await _fetch_publications(fetcher, zip_code)
    deals: List[CouponDeal] = []
    for pub in pubs[:max_publications]:
        merchant = str(pub.get("merchant") or pub.get("merchant_name")
                       or pub.get("name") or "")
        store = _store_for(merchant)
        items = _items_from_publication(pub)
        if not items:
            pub_id = pub.get("id") or pub.get("flyer_id")
            if pub_id:
                params = {"locale": "en"}
                token = os.getenv("FLIPP_ACCESS_TOKEN") or None
                if token:
                    params["access_token"] = token
                data = await fetcher.get_json(
                    f"https://dam.flippenterprise.net/flyerkit/publications/{pub_id}/products",
                    params=params)
                if isinstance(data, list):
                    items = [i for i in data if isinstance(i, dict)]
                elif isinstance(data, dict):
                    for key in ("products", "items", "data"):
                        if isinstance(data.get(key), list):
                            items = data[key]
                            break
        for item in items[:max_items_per_pub]:
            name = str(item.get("name") or item.get("title") or "").strip()
            if len(name) < 4:
                continue
            price = item.get("price") or item.get("current_price") \
                or item.get("sale_price")
            try:
                price_f = float(price) if price is not None else None
            except (TypeError, ValueError):
                price_f = None
            desc = str(item.get("description") or item.get("details") or "")
            deal = CouponDeal(
                store=store, source="flipp_circular", title=name[:300],
                deal_type="weekly_ad_sale", zip_code=zip_code,
                source_url=f"https://flipp.com/search/{zip_code}",
                brand=extract_brand(name), est_shelf_price=price_f,
                fine_print=desc[:500])
            merge_into_deal(deal, desc, title=name)
            deals.append(enrich_deal(deal))
    log.info("flipp_circular: %d items for zip %s", len(deals), zip_code)
    return deals


async def scrape_all(fetcher: SmartFetcher, zip_code: str) -> List[CouponDeal]:
    try:
        return await scrape_flipp(fetcher, zip_code)
    except Exception as e:
        log.warning("flipp scrape failed: %s", e)
        return []
