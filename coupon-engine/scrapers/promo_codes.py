"""Online promo code scraper: RetailMeNot public store pages + merchant
deal pages, plus a cashback-rate tracker parsed from the same pages.

RetailMeNot frequently bot-walls datacenter IPs; every fetch fails soft.
Codes are only emitted when a literal code string is visible on the page —
never invented.
"""
from __future__ import annotations

import logging
import re
from typing import List, Optional

from bs4 import BeautifulSoup

from schema import CouponDeal
from parsers.fine_print import parse_fine_print
from parsers.normalizer import enrich_deal
from scrapers.base import SmartFetcher

log = logging.getLogger("coupon_engine.promo_codes")

# Merchants whose RetailMeNot pages are checked each cycle.
MERCHANTS = [
    "amazon.com", "walmart.com", "target.com", "cvs.com", "walgreens.com",
    "kohls.com", "macys.com", "nike.com", "adidas.com", "bestbuy.com",
    "homedepot.com", "lowes.com", "chewy.com", "instacart.com",
    "doordash.com", "ubereats.com", "groupon.com", "oldnavy.gap.com",
    "jcpenney.com", "ulta.com",
]

CODE_RE = re.compile(r"\b([A-Z][A-Z0-9]{3,19})\b")
CODE_CONTEXT = re.compile(
    r"(code|promo|coupon|use|apply|enter)\D{0,30}$", re.IGNORECASE)


def _codes_from_text(text: str) -> List[str]:
    codes: List[str] = []
    for m in re.finditer(r".{0,40}?\b([A-Z][A-Z0-9]{3,19})\b", text):
        window = m.group(0)
        cand = m.group(1)
        if cand in {"HTTP", "HTML", "SAVE", "WITH", "CODE", "FREE", "SHOP",
                    "SALE", "DEAL", "OFF"}:
            continue
        if CODE_CONTEXT.search(window) or re.search(
                r"(percent|%|off|discount)", window, re.IGNORECASE):
            if cand not in codes:
                codes.append(cand)
    return codes[:10]


async def scrape_retailmenot_merchant(fetcher: SmartFetcher,
                                      merchant: str) -> List[CouponDeal]:
    url = f"https://www.retailmenot.com/view/{merchant}"
    text = await fetcher.get_text(url)
    if not text:
        return []
    if "are you a robot" in text.lower() or "access denied" in text.lower():
        log.info("retailmenot %s: bot wall", merchant)
        return []
    soup = BeautifulSoup(text, "lxml")
    page_text = soup.get_text(" ")
    deals: List[CouponDeal] = []
    codes = _codes_from_text(page_text)
    # Offer headlines: elements whose text mentions % off / $ off / free shipping
    seen_titles = set()
    for el in soup.find_all(["h3", "h4", "a", "div", "span"]):
        t = " ".join(el.get_text(" ").split())
        if len(t) < 12 or len(t) > 160 or t in seen_titles:
            continue
        low = t.lower()
        if not re.search(r"(\d+\s*%\s*off|\$\d+\s*off|free shipping|promo|code)", low):
            continue
        seen_titles.add(t)
        fp = parse_fine_print(t)
        deal = CouponDeal(
            store="Online", source="retailmenot", title=t[:300],
            deal_type="promo_code", zip_code="NATIONWIDE", source_url=url,
            promo_code=fp.promo_code or (codes[0] if codes else None),
            off_amount=fp.off_amount, off_percent=fp.off_percent,
            fine_print=t)
        deals.append(enrich_deal(deal))
        if len(deals) >= 8:
            break
    if not deals and codes:
        for c in codes[:3]:
            deals.append(enrich_deal(CouponDeal(
                store="Online", source="retailmenot",
                title=f"{merchant} promo code {c}", deal_type="promo_code",
                zip_code="NATIONWIDE", source_url=url, promo_code=c)))
    return deals


async def scrape_cashback_rates(fetcher: SmartFetcher) -> List[dict]:
    """Best-effort cashback rate mentions from RetailMeNot's cashback page."""
    url = "https://www.retailmenot.com/cashback"
    text = await fetcher.get_text(url)
    if not text:
        return []
    soup = BeautifulSoup(text, "lxml")
    rates = []
    for m in re.finditer(r"([A-Z][A-Za-z&'. ]{2,30}?)\s+(\d+(?:\.\d+)?)\s*%\s*cash\s*back",
                          soup.get_text(" ")):
        rates.append({"merchant": m.group(1).strip(),
                      "cashback_percent": float(m.group(2)), "source_url": url})
    log.info("retailmenot cashback rates found: %d", len(rates))
    return rates[:50]


async def scrape_all(fetcher: SmartFetcher, zip_code: str) -> List[CouponDeal]:
    out: List[CouponDeal] = []
    for merchant in MERCHANTS:
        try:
            out.extend(await scrape_retailmenot_merchant(fetcher, merchant))
        except Exception as e:
            log.warning("retailmenot %s failed: %s", merchant, e)
    log.info("retailmenot: %d promo deals total", len(out))
    return out
