#!/usr/bin/env python3
"""Coupon Engine pipeline runner.

Usage:
  python run_pipeline.py --zip 50023 [--sources slickdeals,flipp_circular]
                         [--no-webhook] [--output-dir output]

Runs every scraper module, normalizes + dedupes, stores to SQLite,
computes stacks and rolling plans, writes output/*.json, and dispatches
the webhook (no-op when WEBAPP_WEBHOOK_URL is unset).
"""
from __future__ import annotations

import argparse
import asyncio
import json
import logging
import sys
from collections import Counter
from pathlib import Path
from typing import Dict, List

sys.path.insert(0, str(Path(__file__).resolve().parent))

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent / ".env")

from schema import CouponDeal  # noqa: E402
from scrapers.base import SmartFetcher  # noqa: E402
from scrapers import aggregators, circulars, promo_codes, rebate_apps, retail_direct  # noqa: E402
from parsers.normalizer import dedupe_deals, enrich_deal  # noqa: E402
from parsers.stacker import build_rolling_plans, build_stacks  # noqa: E402
from backend.storage import get_storage  # noqa: E402
from backend import webhook  # noqa: E402

logging.basicConfig(level=logging.INFO,
                    format="%(asctime)s %(name)s %(levelname)s %(message)s")
log = logging.getLogger("coupon_engine.pipeline")

# source name -> (module, scrape function)
SOURCE_FUNCS = {
    "cvs_direct": ("retail", retail_direct.scrape_cvs),
    "walgreens_direct": ("retail", retail_direct.scrape_walgreens),
    "target_circle": ("retail", retail_direct.scrape_target),
    "walmart_cash": ("retail", retail_direct.scrape_walmart),
    "ibotta": ("rebate", rebate_apps.scrape_ibotta),
    "fetch": ("rebate", rebate_apps.scrape_fetch),
    "shopkick": ("rebate", rebate_apps.scrape_shopkick),
    "checkout51": ("rebate", rebate_apps.scrape_checkout51),
    "krazy_coupon_lady": ("agg", aggregators.scrape_kcl),
    "hip2save": ("agg", aggregators.scrape_hip2save),
    "free_stuff_finder": ("agg", aggregators.scrape_fsf),
    "slickdeals": ("agg", aggregators.scrape_slickdeals),
    "retailmenot": ("promo", promo_codes.scrape_all),
    "flipp_circular": ("circ", circulars.scrape_all),
}
# The rebate aggregator-feed scan contributes ibotta/fetch/shopkick/
# checkout51-sourced deals; run it once as part of the rebate module.
EXTRA_STEPS = {"rebate_scan": rebate_apps._scan_aggregator_feeds_for_apps}


async def run_scrape(zip_code: str, sources: List[str] | None = None,
                     use_webhook: bool = True) -> Dict:
    """Full scrape cycle. Returns a summary dict with per-source counts."""
    wanted = sources or list(SOURCE_FUNCS.keys())
    fetcher = SmartFetcher()
    all_deals: List[CouponDeal] = []
    per_source: Counter = Counter()
    errors: Dict[str, str] = {}
    try:
        for name in wanted:
            entry = SOURCE_FUNCS.get(name)
            if not entry:
                errors[name] = "unknown source"
                continue
            try:
                deals = await entry[1](fetcher, zip_code)
                per_source[name] += len(deals)
                all_deals.extend(deals)
            except Exception as e:
                errors[name] = str(e)
                log.warning("source %s failed: %s", name, e)
        if any(s in wanted for s in ("ibotta", "fetch", "shopkick", "checkout51")):
            try:
                extra = await EXTRA_STEPS["rebate_scan"](fetcher, zip_code)
                for d in extra:
                    per_source[d.source] += 1
                all_deals.extend(extra)
            except Exception as e:
                errors["rebate_scan"] = str(e)
    finally:
        await fetcher.close()

    all_deals = dedupe_deals([enrich_deal(d) for d in all_deals])
    stacks = build_stacks(all_deals, zip_code=zip_code)
    plans = build_rolling_plans(all_deals, zip_code=zip_code)

    storage = get_storage()
    await storage.init()
    await storage.expire_deals()
    stored = await storage.upsert_deals(all_deals)

    if use_webhook:
        await webhook.dispatch(all_deals, stacks, plans)

    return {"zip_code": zip_code, "per_source": dict(per_source),
            "errors": errors, "total_deals": len(all_deals),
            "stored": stored, "stacks": stacks, "plans": plans,
            "deals": all_deals}


def write_outputs(summary: Dict, output_dir: Path) -> None:
    output_dir.mkdir(parents=True, exist_ok=True)
    (output_dir / "deals.json").write_text(json.dumps(
        [d.model_dump() for d in summary["deals"]], indent=2))
    (output_dir / "stacks.json").write_text(json.dumps(
        [s.model_dump() for s in summary["stacks"]], indent=2))
    (output_dir / "rolling_plans.json").write_text(json.dumps(
        [p.model_dump() for p in summary["plans"]], indent=2))


async def _main() -> int:
    ap = argparse.ArgumentParser(description="Coupon Engine pipeline")
    ap.add_argument("--zip", default="50023")
    ap.add_argument("--sources", default="",
                    help="comma-separated source names (default: all)")
    ap.add_argument("--no-webhook", action="store_true")
    ap.add_argument("--output-dir", default=str(Path(__file__).parent / "output"))
    args = ap.parse_args()

    sources = [s.strip() for s in args.sources.split(",") if s.strip()] or None
    summary = await run_scrape(args.zip, sources=sources,
                               use_webhook=not args.no_webhook)
    write_outputs(summary, Path(args.output_dir))

    print("\n=== Coupon Engine run summary ===")
    print(f"ZIP: {summary['zip_code']}")
    for src, count in sorted(summary["per_source"].items(),
                             key=lambda kv: -kv[1]):
        print(f"  {src:20s} {count}")
    for src, err in summary["errors"].items():
        print(f"  ERROR {src}: {err}")
    print(f"Total unique deals: {summary['total_deals']} "
          f"(stored {summary['stored']})")
    print(f"Stacks: {len(summary['stacks'])}  "
          f"Rolling plans: {len(summary['plans'])}")
    print("\nTop 5 stacks:")
    for s in summary["stacks"][:5]:
        print(f"  [{s.store}] {s.product} — OOP ${s.out_of_pocket:.2f}, "
              f"rewards ${s.total_rewards_earned:.2f}, net ${s.net_final_cost:.2f}"
              f"{' MONEYMAKER' if s.is_moneymaker else ''}")
    print("\nTop 5 rolling plans:")
    for p in summary["plans"][:5]:
        print(f"  [{p.store}] {p.summary} — net ${p.net_final_cost:.2f}")
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(_main()))
