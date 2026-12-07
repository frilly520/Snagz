"""Direct retailer scrapers: CVS, Walgreens, Target Circle, Walmart.

Reality note: all four retailers bot-wall their coupon/weekly-ad JSON
endpoints (Akamai/PerimeterX) and most require a logged-in loyalty account.
These scrapers try, in order:
  1. known public JSON endpoints via SmartFetcher (Chrome TLS impersonation)
  2. Playwright network interception of the public offers pages
  3. generic parsing of any JSON captured
Every failure is logged and returns [] — never fabricated data.
"""
from __future__ import annotations

import logging
import re
from typing import Any, List

from schema import CouponDeal
from parsers.fine_print import merge_into_deal
from parsers.normalizer import enrich_deal
from scrapers.base import SmartFetcher, playwright_capture_json

log = logging.getLogger("coupon_engine.retail_direct")


def _walk_dicts(obj: Any, out: list, depth: int = 0):
    if depth > 6:
        return
    if isinstance(obj, dict):
        out.append(obj)
        for v in obj.values():
            _walk_dicts(v, out, depth + 1)
    elif isinstance(obj, list):
        for v in obj[:200]:
            _walk_dicts(v, out, depth + 1)


def _deal_from_offer_dict(d: dict, store: str, source: str, zip_code: str,
                          page_url: str) -> CouponDeal | None:
    title = (d.get("title") or d.get("name") or d.get("description")
             or d.get("offerDescription") or d.get("headline") or "")
    title = re.sub(r"<[^>]+>", " ", str(title))
    title = " ".join(title.split())
    if len(title) < 6:
        return None
    details = str(d.get("details") or d.get("terms") or d.get("finePrint") or "")
    deal_type = "store_coupon"
    low = (title + " " + details).lower()
    if "manufacturer" in low:
        deal_type = "manufacturer_coupon"
    elif "spend" in low and "get" in low:
        deal_type = "reward_threshold"
    deal = CouponDeal(store=store, source=source, title=title[:300],
                      deal_type=deal_type, zip_code=zip_code,
                      source_url=page_url,
                      expires_at=str(d.get("expiresAt") or d.get("endDate") or "") or None)
    merge_into_deal(deal, details, title=title)
    val = d.get("value") or d.get("offerValue") or d.get("amount")
    if isinstance(val, (int, float)) and deal.off_amount == 0:
        deal.off_amount = float(val)
    return enrich_deal(deal)


async def _try_json_endpoints(fetcher: SmartFetcher, urls: List[str],
                              store: str, source: str, zip_code: str,
                              page_url: str) -> List[CouponDeal]:
    deals: List[CouponDeal] = []
    for url in urls:
        data = await fetcher.get_json(url)
        if not data:
            continue
        dicts: list = []
        _walk_dicts(data, dicts)
        for d in dicts:
            deal = _deal_from_offer_dict(d, store, source, zip_code, page_url)
            if deal:
                deals.append(deal)
        if deals:
            log.info("%s: parsed %d offers from %s", source, len(deals), url)
            break
    return deals


async def scrape_cvs(fetcher: SmartFetcher, zip_code: str) -> List[CouponDeal]:
    page = "https://www.cvs.com/coupon-center"
    urls = [
        f"https://www.cvs.com/retail/couponcenter/api/coupons?zipCode={zip_code}",
        "https://www.cvs.com/weeklyad/browse/browse-home.jsp",
    ]
    deals = await _try_json_endpoints(fetcher, urls, "CVS", "cvs_direct",
                                      zip_code, page)
    if not deals:
        captured = await playwright_capture_json(
            page, ["coupon", "offer", "weeklyad", "api"])
        for url, payload in captured.items():
            dicts: list = []
            _walk_dicts(payload, dicts)
            for d in dicts:
                deal = _deal_from_offer_dict(d, "CVS", "cvs_direct",
                                             zip_code, page)
                if deal:
                    deals.append(deal)
    if not deals:
        log.info("cvs_direct: 0 deals (endpoints bot-walled / login-gated)")
    return deals


async def scrape_walgreens(fetcher: SmartFetcher, zip_code: str) -> List[CouponDeal]:
    page = "https://www.walgreens.com/offers/offers.jsp"
    urls = [
        f"https://www.walgreens.com/swan-services/v1/coupons/deals?zipCode={zip_code}",
        "https://www.walgreens.com/offers/api/v1/coupons",
    ]
    deals = await _try_json_endpoints(fetcher, urls, "Walgreens",
                                      "walgreens_direct", zip_code, page)
    if not deals:
        captured = await playwright_capture_json(
            page, ["coupon", "offer", "swan-services"])
        for url, payload in captured.items():
            dicts: list = []
            _walk_dicts(payload, dicts)
            for d in dicts:
                deal = _deal_from_offer_dict(d, "Walgreens", "walgreens_direct",
                                             zip_code, page)
                if deal:
                    deals.append(deal)
    if not deals:
        log.info("walgreens_direct: 0 deals (endpoints bot-walled / login-gated)")
    return deals


async def scrape_target(fetcher: SmartFetcher, zip_code: str) -> List[CouponDeal]:
    page = "https://www.target.com/circle/offers"
    urls = [
        f"https://api.target.com/offers/v1/offers?zip={zip_code}",
        "https://redsky.target.com/redsky_aggregations/v1/web/circle_offers_v1",
    ]
    deals = await _try_json_endpoints(fetcher, urls, "Target", "target_circle",
                                      zip_code, page)
    if not deals:
        log.info("target_circle: 0 deals (Circle API requires a signed-in session / API key)")
    return deals


async def scrape_walmart(fetcher: SmartFetcher, zip_code: str) -> List[CouponDeal]:
    page = "https://www.walmart.com/cp/coupons/1078944"
    deals = await _try_json_endpoints(
        fetcher, ["https://www.walmart.com/cp/module/coupons"], "Walmart",
        "walmart_cash", zip_code, page)
    if not deals:
        log.info("walmart_cash: 0 deals (Walmart blocks datacenter traffic; no public coupon feed)")
    return deals


async def scrape_all(fetcher: SmartFetcher, zip_code: str) -> List[CouponDeal]:
    out: List[CouponDeal] = []
    for fn in (scrape_cvs, scrape_walgreens, scrape_target, scrape_walmart):
        try:
            out.extend(await fn(fetcher, zip_code))
        except Exception as e:
            log.warning("%s failed: %s", fn.__name__, e)
    return out
