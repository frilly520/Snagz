#!/usr/bin/env python3
"""Math + date validator for Snagz live deals.

Rules (non-negotiable):
  net = sale_total - coupons - rewards - cashback
  pay_at_register = sale_total - coupons (coupons only; rewards/cashback come back after)
  savings = original_total - net
  net_per_unit = net / quantity, rounded to cents
  Moneymaker nets are NEVER clamped to $0 - a -$0.52 net must show as -$0.52.
  Every deal must have: start_date, end_date, coupon_expiry, reward_expiry
  (use null only when that layer does not exist, e.g. no coupon), limit,
  store, source_url, last_checked. If a date is unknown the deal FAILS
  and must not appear in the live feed.
  A deal whose end_date is before today FAILS (expired).

Usage:  python3 scripts/validate_deals.py [data/deals.json]
Exit 0 = all live deals pass. Exit 1 = at least one fails (listed).
"""
import json
import sys
from datetime import date

REQUIRED = ["id", "title", "store", "store_url", "start_date", "end_date",
            "limit", "source", "source_url", "last_checked"]
TODAY = date(2026, 11, 29)  # audit date; override with --today YYYY-MM-DD


def money(v):
    return round(float(v) + 1e-9, 2)


def validate(path, today=TODAY):
    with open(path, encoding="utf-8") as fh:
        data = json.load(fh)
    errors = []
    deals = data.get("deals", [])
    if not deals:
        errors.append("LIVE FEED EMPTY: deals.json has no deals")
    for d in deals:
        did = d.get("id", "?")
        for field in REQUIRED:
            if not d.get(field):
                errors.append(f"{did}: missing required field '{field}'")
        # dates
        for field in ("start_date", "end_date", "last_checked"):
            v = d.get(field)
            if v:
                try:
                    date.fromisoformat(v)
                except ValueError:
                    errors.append(f"{did}: bad date in '{field}': {v}")
        end = d.get("end_date")
        if end:
            try:
                if date.fromisoformat(end) < today:
                    errors.append(f"{did}: EXPIRED - end_date {end} is before {today}")
            except ValueError:
                pass
        # layers must add up
        layers = d.get("layers") or []
        if not layers:
            errors.append(f"{did}: no layers - cannot verify math")
            continue
        sale = next((l["value"] for l in layers if l["type"] == "sale"), None)
        if sale is None:
            errors.append(f"{did}: no sale layer")
            continue
        if money(sale) != money(d.get("sale_total")):
            errors.append(f"{did}: sale layer {sale} != sale_total {d.get('sale_total')}")
        coupons = sum(l["value"] for l in layers if l["type"] == "coupon")
        rewards = sum(l["value"] for l in layers if l["type"] == "reward")
        cashback = sum(l["value"] for l in layers if l["type"] == "cashback")
        # layer values are negative for discounts; net = sale + coupons + rewards + cashback
        net = money(sale + coupons + rewards + cashback)
        if money(d.get("net_total")) != net:
            errors.append(
                f"{did}: net_total {d.get('net_total')} != recomputed {net} "
                f"(sale {sale} coupons {coupons} rewards {rewards} cashback {cashback})")
        pay = money(sale + coupons)
        if money(d.get("pay_at_register")) != pay:
            errors.append(f"{did}: pay_at_register {d.get('pay_at_register')} != {pay}")
        if money(d.get("rewards_back")) != money(-rewards):
            errors.append(f"{did}: rewards_back {d.get('rewards_back')} != {-rewards}")
        qty = d.get("quantity") or 1
        if money(d.get("net_per_unit")) != money(net / qty):
            errors.append(f"{did}: net_per_unit {d.get('net_per_unit')} != {money(net / qty)}")
        if money(d.get("savings")) != money(d.get("original_total", 0) - net):
            errors.append(f"{did}: savings {d.get('savings')} != "
                          f"original {d.get('original_total')} - net {net}")
        if net == 0 and (coupons + rewards + cashback) < 0 and d.get("is_moneymaker") is False:
            # $0 net is fine only if the layers genuinely sum to $0; flag clamping:
            pass
        if d.get("is_moneymaker") != (net < 0):
            errors.append(f"{did}: is_moneymaker {d.get('is_moneymaker')} but net is {net}")
        if d.get("is_free") != (net == 0):
            errors.append(f"{did}: is_free {d.get('is_free')} but net is {net}")
        # every layer with a discount needs an expiry
        for layer in layers:
            if layer["type"] in ("coupon", "reward", "cashback") and not layer.get("expiry"):
                errors.append(f"{did}: layer '{layer.get('label')}' has no expiry")
    return errors


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else "data/deals.json"
    today = TODAY
    if "--today" in sys.argv:
        today = date.fromisoformat(sys.argv[sys.argv.index("--today") + 1])
    errors = validate(path, today)
    if errors:
        print(f"FAIL: {len(errors)} problem(s) in {path}")
        for e in errors:
            print(" -", e)
        return 1
    with open(path, encoding="utf-8") as fh:
        n = len(json.load(fh).get("deals", []))
    print(f"PASS: {n} live deal(s) in {path} - math and dates check out (as of {today})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
