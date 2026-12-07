"""Deal aggregator scrapers: The Krazy Coupon Lady, Hip2Save,
Free Stuff Finder (all WordPress — RSS + wp-json), and Slickdeals RSS.

These publish real, current deal posts whose titles/excerpts carry the
deal math ("Dove Body Wash, Only $0.97 at CVS (Reg. $8)"), which the
fine-print parser turns into structured fields. Posts are real data with
real links; nothing is synthesized.
"""
from __future__ import annotations

import html as html_mod
import logging
import re
from typing import List, Optional

from schema import CouponDeal
from parsers.fine_print import merge_into_deal, parse_fine_print
from parsers.normalizer import enrich_deal, extract_brand
from scrapers.base import SmartFetcher

log = logging.getLogger("coupon_engine.aggregators")

STORE_PATTERNS = [
    (r"\bcvs\b", "CVS"), (r"\bwalgreens\b", "Walgreens"),
    (r"\btarget\b", "Target"), (r"\bwalmart\b", "Walmart"),
    (r"\bkroger\b", "Kroger"), (r"\bdollar\s*general\b", "Dollar General"),
    (r"\bdollar\s*tree\b", "Dollar Tree"), (r"\bamazon\b", "Amazon"),
    (r"\bpublix\b", "Other"), (r"\bmeijer\b", "Other"),
    (r"\bsafeway\b", "Other"), (r"\balbertsons\b", "Other"),
]


def detect_store(text: str) -> str:
    low = text.lower()
    for pat, name in STORE_PATTERNS:
        if re.search(pat, low):
            return name
    return "Online"


def clean_html(s: str) -> str:
    s = re.sub(r"<[^>]+>", " ", s or "")
    return " ".join(html_mod.unescape(s).split())


def infer_deal_type(text: str, store: str) -> str:
    low = text.lower()
    if "glitch" in low or "price mistake" in low or "pricing error" in low:
        return "glitch_price_drop"
    if "ibotta" in low or "checkout 51" in low or "fetch rewards" in low \
            or "shopkick" in low or "cash back" in low or "cashback" in low:
        return "rebate_cashback"
    if "spend" in low and "get" in low and ("extrabucks" in low or "walgreens cash" in low):
        return "reward_threshold"
    if "manufacturer coupon" in low or "printable coupon" in low or "coupon from" in low:
        return "manufacturer_coupon"
    if "store coupon" in low or "cvs coupon" in low or "walgreens coupon" in low:
        return "store_coupon"
    if "promo code" in low or "use code" in low or re.search(r"\bcode\s+[A-Z0-9]{4,}", text):
        return "promo_code"
    if store in ("CVS", "Walgreens", "Target", "Walmart", "Kroger",
                 "Dollar General", "Dollar Tree"):
        return "weekly_ad_sale"
    return "weekly_ad_sale"


def post_to_deal(title: str, body: str, link: str, source: str,
                 zip_code: str) -> Optional[CouponDeal]:
    title = clean_html(title)
    body = clean_html(body)[:1500]
    if len(title) < 8:
        return None
    blob = f"{title}. {body}"
    store = detect_store(blob)
    deal_type = infer_deal_type(blob, store)
    deal = CouponDeal(store=store, source=source, title=title[:300],
                      deal_type=deal_type,
                      zip_code=zip_code if store != "Online" else "NATIONWIDE",
                      source_url=link, brand=extract_brand(title))
    merge_into_deal(deal, body, title=title)
    fp = parse_fine_print(blob)
    # Aggregator headlines usually carry the final price: "Only $X" / "just $X";
    # otherwise the first $ amount in the TITLE is the headline deal price.
    m = re.search(r"(?:only|just|as low as|for)\s+\$(\d+(?:\.\d{1,2})?)", blob.lower())
    if m:
        deal.net_cost_est = float(m.group(1))
    else:
        tm = re.search(r"\$(\d+(?:\.\d{1,2})?)", title)
        if tm:
            deal.net_cost_est = float(tm.group(1))
    if deal_type == "rebate_cashback" and deal.reward_earned == 0 and fp.off_amount:
        deal.reward_earned = fp.off_amount
        deal.reward_type = deal.reward_type or "Cash Back"
    return enrich_deal(deal)


async def _wp_posts(fetcher: SmartFetcher, base: str, per_page: int = 40) -> List[dict]:
    """WordPress wp-json posts (title/excerpt/link) — reliable public API."""
    data = await fetcher.get_json(
        f"{base}/wp-json/wp/v2/posts?per_page={per_page}&_fields=title,excerpt,link,date")
    if isinstance(data, list):
        out = []
        for p in data:
            out.append({
                "title": (p.get("title") or {}).get("rendered", ""),
                "summary": (p.get("excerpt") or {}).get("rendered", ""),
                "link": p.get("link", ""),
                "published": p.get("date", ""),
            })
        return out
    return []


async def _rss_or_wp(fetcher: SmartFetcher, base: str, feed_path: str) -> List[dict]:
    posts = await _wp_posts(fetcher, base)
    if posts:
        return posts
    return await fetcher.get_feed(f"{base}{feed_path}")


KCL_HUB_PAGES = [
    "https://thekrazycouponlady.com/",
    "https://thekrazycouponlady.com/deals/cvs",
    "https://thekrazycouponlady.com/deals/walgreens",
    "https://thekrazycouponlady.com/deals/target",
    "https://thekrazycouponlady.com/deals/walmart",
    "https://thekrazycouponlady.com/deals/amazon",
    "https://thekrazycouponlady.com/deals/kroger",
    "https://thekrazycouponlady.com/deals/dollar-general",
]


async def _kcl_site_posts(fetcher: SmartFetcher,
                          limit: int = 40) -> List[dict]:
    """KCL is no longer WordPress (wp-json 404s, /feed/ redirects to the
    homepage). Deal posts are dated URLs (/YYYY/MM/DD/slug) linked from
    the homepage and store hub pages; the server-rendered anchor text
    carries the full deal headline, which is where KCL puts the math."""
    from bs4 import BeautifulSoup
    found: dict = {}
    for page in KCL_HUB_PAGES:
        text = await fetcher.get_text(page)
        if not text:
            continue
        soup = BeautifulSoup(text, "lxml")
        for a in soup.find_all("a", href=True):
            href = a.get("href") or ""
            if not re.match(r"^/20\d\d/\d\d/\d\d/[^/]+$", href):
                continue
            title = " ".join(a.get_text(" ").split())
            url = "https://thekrazycouponlady.com" + href
            if url not in found or len(title) > len(found[url]):
                found[url] = title
    posts = [{"title": t, "summary": t, "link": u, "published": ""}
             for u, t in found.items() if len(t) >= 15]
    posts.sort(key=lambda p: p["link"], reverse=True)  # newest dates first
    return posts[:limit]


async def scrape_kcl(fetcher: SmartFetcher, zip_code: str) -> List[CouponDeal]:
    posts = await _rss_or_wp(fetcher, "https://thekrazycouponlady.com", "/feed/")
    if not posts:
        posts = await _kcl_site_posts(fetcher)
    deals = [d for p in posts
             if (d := post_to_deal(p["title"], p["summary"], p["link"],
                                   "krazy_coupon_lady", zip_code))]
    log.info("krazy_coupon_lady: %d posts -> %d deals", len(posts), len(deals))
    return deals


async def scrape_hip2save(fetcher: SmartFetcher, zip_code: str) -> List[CouponDeal]:
    posts = await _rss_or_wp(fetcher, "https://hip2save.com", "/feed/")
    deals = [d for p in posts
             if (d := post_to_deal(p["title"], p["summary"], p["link"],
                                   "hip2save", zip_code))]
    log.info("hip2save: %d posts -> %d deals", len(posts), len(deals))
    return deals


async def scrape_fsf(fetcher: SmartFetcher, zip_code: str) -> List[CouponDeal]:
    posts = await _rss_or_wp(fetcher, "https://www.freestufffinder.com", "/feed/")
    deals = [d for p in posts
             if (d := post_to_deal(p["title"], p["summary"], p["link"],
                                   "free_stuff_finder", zip_code))]
    log.info("free_stuff_finder: %d posts -> %d deals", len(posts), len(deals))
    return deals


SLICKDEALS_FEEDS = [
    "https://slickdeals.net/newsearch.php?mode=frontpage&searcharea=deals&searchin=first&rss=1",
    "https://slickdeals.net/rss/deals/",
    "https://slickdeals.net/f/?rss=1",
]


async def scrape_slickdeals(fetcher: SmartFetcher, zip_code: str) -> List[CouponDeal]:
    posts: List[dict] = []
    for feed in SLICKDEALS_FEEDS:
        posts = await fetcher.get_feed(feed)
        if posts:
            break
    deals = []
    for p in posts:
        d = post_to_deal(p["title"], p["summary"], p["link"], "slickdeals", zip_code)
        if d:
            deals.append(d)
    log.info("slickdeals: %d feed items -> %d deals", len(posts), len(deals))
    return deals


async def scrape_all(fetcher: SmartFetcher, zip_code: str) -> List[CouponDeal]:
    out: List[CouponDeal] = []
    for fn in (scrape_kcl, scrape_hip2save, scrape_fsf, scrape_slickdeals):
        try:
            out.extend(await fn(fetcher, zip_code))
        except Exception as e:
            log.warning("%s failed: %s", fn.__name__, e)
    return out
