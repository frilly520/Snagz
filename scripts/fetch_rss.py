#!/usr/bin/env python3
"""Fetch live deal items from free, no-key, no-signup RSS feeds.

Sources (all tested working 2026-11-29, no API key, no account):
  - Slickdeals search/frontpage RSS:
      https://slickdeals.net/newsearch.php?q={query}&rss=1
      (frontpage = q empty / forum choice 9; search = any query)
  - Hip2Save: https://hip2save.com/feed/
  - Southern Savers: https://www.southernsavers.com/feed/
  - OzBargain (AU only): https://www.ozbargain.com.au/deals/feed

Do NOT add: Reddit RSS (blocked in this environment), DealNews (empty),
Brad's Deals (returns HTML), RetailMeNot (empty), Google Search Grounding
(requires an API key / quota - the exact thing Snagz must not depend on).

Stdlib only - no pip installs. Polite User-Agent, 1 request per feed,
10s timeout. Writes data/live-deals.json next to this script's project root.
Run:  python3 scripts/fetch_rss.py
"""
import json
import os
import sys
import time
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_PATH = os.path.join(PROJECT_ROOT, "data", "live-deals.json")
UA = "SnagzDealBot/1.0 (free RSS aggregator; +https://snagz.vercel.app/)"

FEEDS = [
    {
        "source": "Slickdeals Frontpage",
        "source_url": "https://slickdeals.net/",
        "feed_url": "https://slickdeals.net/newsearch.php?rss=1&forumchoice%5B%5D=9&mode=frontpage",
        "region": "US",
        "limit": 15,
    },
    {
        "source": "Slickdeals Search: coupons",
        "source_url": "https://slickdeals.net/newsearch.php?q=coupons",
        "feed_url": "https://slickdeals.net/newsearch.php?q=coupons&rss=1",
        "region": "US",
        "limit": 10,
    },
    {
        "source": "Hip2Save",
        "source_url": "https://hip2save.com/",
        "feed_url": "https://hip2save.com/feed/",
        "region": "US",
        "limit": 15,
    },
    {
        "source": "Southern Savers",
        "source_url": "https://www.southernsavers.com/",
        "feed_url": "https://www.southernsavers.com/feed/",
        "region": "US",
        "limit": 15,
    },
    {
        "source": "OzBargain",
        "source_url": "https://www.ozbargain.com.au/",
        "feed_url": "https://www.ozbargain.com.au/deals/feed",
        "region": "AU",
        "limit": 10,
    },
]


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=15) as resp:
        return resp.read()


def parse_feed(xml_bytes, feed):
    items = []
    root = ET.fromstring(xml_bytes)
    # RSS 2.0: channel/item ; Atom: entry
    for el in root.iter("item"):
        title = (el.findtext("title") or "").strip()
        link = (el.findtext("link") or "").strip()
        pub = (el.findtext("pubDate") or "").strip()
        desc = (el.findtext("description") or "").strip()
        if not title or not link:
            continue
        items.append({
            "title": title,
            "link": link,
            "source": feed["source"],
            "source_url": feed["source_url"],
            "region": feed["region"],
            "published": pub,
            "description": desc[:300],
        })
        if len(items) >= feed["limit"]:
            break
    if not items:
        for el in root.iter("{http://www.w3.org/2005/Atom}entry"):
            title = (el.findtext("{http://www.w3.org/2005/Atom}title") or "").strip()
            link_el = el.find("{http://www.w3.org/2005/Atom}link")
            link = link_el.get("href", "") if link_el is not None else ""
            pub = (el.findtext("{http://www.w3.org/2005/Atom}updated") or "").strip()
            if not title or not link:
                continue
            items.append({
                "title": title,
                "link": link,
                "source": feed["source"],
                "source_url": feed["source_url"],
                "region": feed["region"],
                "published": pub,
                "description": "",
            })
            if len(items) >= feed["limit"]:
                break
    return items


def main():
    all_items = []
    report = []
    for feed in FEEDS:
        try:
            data = fetch(feed["feed_url"])
            items = parse_feed(data, feed)
            report.append(f"{feed['source']}: {len(items)} items")
            all_items.extend(items)
        except Exception as exc:  # keep going if one feed is down
            report.append(f"{feed['source']}: FAILED ({exc})")
        time.sleep(1)  # polite: 1 request per feed, spaced out
    # De-duplicate by link, newest first (keep feed order otherwise)
    seen = set()
    unique = []
    for item in all_items:
        if item["link"] in seen:
            continue
        seen.add(item["link"])
        unique.append(item)
    payload = {
        "fetched_at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "fetched_date": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "sources": [f["source"] for f in FEEDS],
        "note": "Free RSS feeds only. No API key, no signup. Items are community/blog posts - "
                "verify the price and expiry on the linked page before buying. "
                "OzBargain items are Australia-only (AU).",
        "count": len(unique),
        "items": unique,
    }
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8") as fh:
        json.dump(payload, fh, indent=2, ensure_ascii=False)
    for line in report:
        print(line)
    print(f"Total unique items: {len(unique)} -> {OUT_PATH}")
    return 0 if unique else 1


if __name__ == "__main__":
    sys.exit(main())
