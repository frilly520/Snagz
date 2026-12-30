#!/usr/bin/env python3
"""Export coupon-engine output into the Snagz app's deal format.

Reads output/deals.json + output/stacks.json (engine schema) and writes a
snapshot-style envelope — {generatedAt, generator, counts, deals,
promoCodes} — whose deals follow the exact field conventions of
Snagz's data/deals-snapshot.json (see frilly520/Snagz server/db.ts and
src/types.ts), so the file can be loaded the same way.

Nothing is invented: prices/codes come straight from the scraped deals.
Observed time is each item's own scraped_at (never bulk export time);
dealScore is discount depth from real prices or null; confidence is
null (insufficient data). FREE only when checkout today is $0. Promo
codes are UNVERIFIED — collected, never checkout-tested.

Usage:
  python export_snagz.py [--deals output/deals.json]
                         [--stacks output/stacks.json]
                         --out ../data/engine-deals.json
"""
from __future__ import annotations

import argparse
import json
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

# engine store -> (snagz storeId, storeName, storeDomain, local logo slug)
STORE_MAP = {
    "CVS": ("store-cvs", "CVS Pharmacy", "cvs.com", "cvs"),
    "Walgreens": ("store-walgreens", "Walgreens", "walgreens.com", "walgreens"),
    "Target": ("store-target", "Target", "target.com", "target"),
    "Walmart": ("store-walmart", "Walmart", "walmart.com", "walmart"),
    "Kroger": ("store-kroger", "Kroger", "kroger.com", "kroger"),
    "Dollar General": ("store-dollar-general", "Dollar General",
                       "dollargeneral.com", "dollar-general"),
    "Dollar Tree": ("store-dollar-tree", "Dollar Tree",
                    "dollartree.com", "dollar-tree"),
    "Amazon": ("store-amazon", "Amazon", "amazon.com", "amazon"),
}

CATEGORY_MAP = {
    "personal_care": "Personal Care",
    "household": "Household",
    "food_grocery": "Grocery",
    "baby": "Baby",
    "health_pharmacy": "Health & Pharmacy",
    "electronics": "Retail & Electronics",
    "apparel": "Apparel",
    "other": "General",
}

SOURCE_LABEL = {
    "cvs_direct": "CVS (direct)",
    "walgreens_direct": "Walgreens (direct)",
    "target_circle": "Target Circle (direct)",
    "walmart_cash": "Walmart (direct)",
    "ibotta": "Ibotta offer via deal blogs",
    "fetch": "Fetch Rewards offer via deal blogs",
    "shopkick": "Shopkick offer via deal blogs",
    "checkout51": "Checkout 51 public offers list",
    "krazy_coupon_lady": "The Krazy Coupon Lady",
    "hip2save": "Hip2Save",
    "free_stuff_finder": "Free Stuff Finder",
    "slickdeals": "Slickdeals",
    "retailmenot": "RetailMeNot",
    "flipp_circular": "Flipp weekly ads",
}



def _store_fields(deal: dict) -> tuple[str, str, str, str]:
    store = deal.get("store") or "Other"
    if store in STORE_MAP:
        sid, name, domain, slug = STORE_MAP[store]
        return sid, name, domain, f"/logos/{slug}.svg"
    url = deal.get("source_url") or ""
    host = urlparse(url).netloc.replace("www.", "") or "online"
    return "store-online", "Online Retailer", host, ""


def _deal_type(deal: dict) -> str:
    t = deal.get("deal_type")
    if t == "promo_code":
        return "coupon_code"
    if t == "rebate_cashback":
        return "rebate"
    return "sale"


def _discount_display(deal: dict) -> str:
    if deal.get("promo_code"):
        return f"Code: {deal['promo_code']}"
    if deal.get("off_amount"):
        return f"${deal['off_amount']:.2f} OFF"
    if deal.get("off_percent"):
        return f"{deal['off_percent']:g}% OFF"
    if deal.get("reward_earned"):
        rt = deal.get("reward_type") or "Cash Back"
        return f"${deal['reward_earned']:.2f} {rt}"
    if deal.get("net_cost_est") is not None:
        return f"${deal['net_cost_est']:.2f}"
    if deal.get("est_shelf_price") is not None:
        return f"${deal['est_shelf_price']:.2f}"
    return "Sale"


def _score(deal: dict):
    """Discount depth from real prices only, else None (insufficient)."""
    shelf = deal.get("est_shelf_price") or 0
    net = deal.get("net_cost_est")
    if shelf and net is not None and shelf > 0:
        return int(round(max(0.0, min(1.0, (shelf - net) / shelf)) * 100))
    if deal.get("off_percent"):
        return int(round(min(deal["off_percent"], 100)))
    return None


def _score_label(score) -> str:
    if score is None:
        return "Insufficient data"
    if score >= 75:
        return "Outstanding Deal"
    if score >= 50:
        return "Excellent Deal"
    if score >= 35:
        return "Great Deal"
    if score >= 20:
        return "Good Value"
    if score >= 10:
        return "Average"
    return "Low Value"


_AFFILIATE_MARKERS = ("viglink", "sovrn", "skimlinks", "shareasale",
                      "anrdoezrs", "dpbolvw", "jdoqocy", "kqzyfj",
                      "tkqlhce", "awin1", "impact.com", "pxf.io", "sjv.io")


def _is_affiliate(url: str) -> bool:
    u = (url or "").lower()
    if any(m in u for m in _AFFILIATE_MARKERS):
        return True
    # merchant-specific unambiguous params; URL preserved exactly
    if "amazon." in u and "tag=" in u:
        return True
    if "ebay." in u and ("campid=" in u or "customid=" in u):
        return True
    return any(k in u for k in ("aff_id=", "affiliate_id=", "irclickid=",
                                "awc=", "sscid=", "ranmid=", "cjevent="))


def _observed(deal: dict) -> str:
    """Per-item scraped_at; '' when unknown (TTL-expires, never bulk)."""
    return deal.get("scraped_at") or deal.get("collected_at") or ""


def deal_to_snagz(deal: dict, now_iso: str) -> dict:
    sid, sname, sdomain, logo = _store_fields(deal)
    source = deal.get("source") or ""
    label = f"Coupon Engine · {SOURCE_LABEL.get(source, source)}"
    observed = _observed(deal)
    score = _score(deal)
    title = deal.get("title") or ""
    desc_bits = [title]
    if deal.get("fine_print"):
        desc_bits.append(deal["fine_print"])
    desc_bits.append(
        f"Collected by the Snagz coupon engine from "
        f"{SOURCE_LABEL.get(source, source)}.")
    net = deal.get("net_cost_est")
    shelf = deal.get("est_shelf_price")
    oop = net if net is not None else None
    is_mm = bool(deal.get("is_moneymaker"))
    mm_amt = None
    if is_mm and deal.get("reward_earned") is not None and oop is not None:
        mm_amt = round(deal["reward_earned"] - oop, 2)
    exp = {"expirationSource": "unknown",
           "expirationConfidence": None,
           "label": "See source for end date",
           "isExpiringSoon": False, "isExpired": False}
    if deal.get("expires_at"):
        exp = {"expirationSource": "source_listing",
               "expirationConfidence": None,
               "label": f"Expires {deal['expires_at'][:10]}",
               "expirationDate": deal["expires_at"],
               "isExpiringSoon": False, "isExpired": False}
    out = {
        "id": f"engine-{deal.get('deal_id', '')[:16]}",
        "title": title,
        "description": " — ".join(desc_bits)[:600],
        "storeId": sid,
        "storeName": sname,
        "storeLogo": logo,
        "storeDomain": sdomain,
        "dealType": _deal_type(deal),
        "discountDisplay": _discount_display(deal),
        "category": CATEGORY_MAP.get(deal.get("category") or "other",
                                     "General"),
        "targetUrl": deal.get("source_url") or "",
        "directMerchantUrl": deal.get("source_url") or "",
        "isAffiliateLink": _is_affiliate(deal.get("source_url") or ""),
        "channel": "ONLINE" if (deal.get("zip_code") == "NATIONWIDE"
                                or sid == "store-online")
                   else "ONLINE_AND_IN_STORE",
        "geoAvailabilityText": "Nationwide & Online"
                               if deal.get("zip_code") == "NATIONWIDE"
                               else f"ZIP {deal.get('zip_code')}",
        # FREE only when checkout today is truly $0; net-zero after
        # delayed rewards is NOT_FREE (pay/earn/net at serve time).
        "freeClassification": "$0_FREE" if deal.get("out_of_pocket") == 0
                              else "NOT_FREE",
        "dealScore": score,
        "dealScoreLabel": _score_label(score),
        "dataConfidence": None,
        "productName": deal.get("canonical_product") or title,
        "brand": deal.get("brand") or "",
        "sourceName": label,
        "sourceUrl": deal.get("source_url") or "",
        "sourcePriority": 5,
        "createdAt": observed,
        "observedAt": observed or None,
        "verification": {
            "status": "ACTIVE",
            "lastChecked": observed,
            "lastSuccessful": observed,
            "method": "public_web_feed",
            "source": label,
            "confidenceScore": None,
            "userConfirmations": 0,
            "userFailureReports": 0,
        },
        "expiration": exp,
        "tags": [t for t in [deal.get("brand"), label] if t],
    }
    if deal.get("promo_code"):
        out["code"] = deal["promo_code"]
    if shelf is not None:
        out["originalPrice"] = shelf
    if net is not None:
        out["currentPrice"] = net
        out["estimatedFinalPrice"] = net
    if oop is not None:
        out["outOfPocketPrice"] = oop
    if is_mm:
        out["isMoneyMaker"] = True
        if mm_amt is not None:
            out["moneyMakerAmount"] = mm_amt
    if shelf and net is not None and shelf > net:
        out["estimatedSavingsDollar"] = round(shelf - net, 2)
        out["estimatedSavingsPercent"] = int(round((shelf - net) / shelf * 100))
    return out


def stack_to_snagz(stack: dict, now_iso: str) -> dict | None:
    """Stacks with real savings components become deals with a full
    savingsRecipe (the app's stacking display format)."""
    if not (stack.get("total_rewards_earned") or stack.get("total_coupons_off")):
        return None
    fake = {
        "store": stack.get("store"), "source": "stacker",
        "title": f"{stack.get('product', 'Deal')} — stacked deal",
        "canonical_product": stack.get("product"),
        "brand": stack.get("brand"), "category": stack.get("category"),
        "deal_type": "weekly_ad_sale", "zip_code": stack.get("zip_code"),
        "est_shelf_price": stack.get("total_shelf_price"),
        # estimatedFinalPrice is checkout-today, never net of delayed value
        "net_cost_est": stack.get("out_of_pocket") or 0,
        "is_moneymaker": stack.get("is_moneymaker"),
        "reward_earned": stack.get("delayed_value")
            or stack.get("total_rewards_earned"),
        "source_url": "",
    }
    out = deal_to_snagz(fake, now_iso)
    out["id"] = f"engine-stack-{stack.get('stack_id', '')[:16]}"
    out["sourceName"] = "Coupon Engine · Stack Builder"
    out["verification"]["source"] = "Coupon Engine · Stack Builder"
    qty = stack.get("qty") or 1
    shelf = stack.get("total_shelf_price") or 0
    oop = stack.get("out_of_pocket") or 0
    rewards = stack.get("delayed_store_rewards")
    if rewards is None:
        rewards = stack.get("total_rewards_earned") or 0
    rebates = stack.get("delayed_receipt_rebates") or 0
    delayed = stack.get("delayed_value")
    if delayed is None:
        delayed = round(rewards + rebates, 2)
    net = stack.get("true_net_cost")
    if net is None:
        net = stack.get("net_final_cost") or 0
    out["savingsRecipe"] = {
        "whatToBuy": stack.get("product") or out["title"],
        "quantityRequired": qty,
        "regularUnitPrice": round(shelf / qty, 2) if qty else shelf,
        "regularTotalPrice": shelf,
        "saleTotalPrice": shelf,
        "coupons": [],
        "totalCouponsDiscount": stack.get("total_coupons_off") or 0,
        "outOfPocketToday": oop,
        "rewardsEarned": [],
        "totalRewardsEarned": rewards,
        "cashbackRebates": [],
        "totalCashbackRebates": rebates,
        "checkoutToday": oop,
        "delayedValue": delayed,
        "trueNetCost": net,
        "effectiveNetCost": net,
        "effectiveNetPerUnit": round(net / qty, 2) if qty else net,
        "isMoneyMaker": bool(stack.get("is_moneymaker")),
        "stepByStepInstructions": [
            {"stepNumber": i + 1, "instruction": line}
            for i, line in enumerate(stack.get("components") or [])
        ],
    }
    if stack.get("is_moneymaker"):
        out["savingsRecipe"]["moneyMakerAmount"] = round(delayed - oop, 2)
    return out


def _observed_ms(deal: dict) -> int:
    obs = _observed(deal)
    if not obs:
        return 0
    try:
        return int(datetime.fromisoformat(obs.replace("Z", "+00:00")).timestamp() * 1000)
    except ValueError:
        return 0


def promo_to_snagz(deal: dict, now_ms: int) -> dict | None:
    code = deal.get("promo_code")
    if not code:
        return None
    sid, sname, sdomain, logo = _store_fields(deal)
    if deal.get("off_percent"):
        disc, dtype, dval = f"{deal['off_percent']:g}% OFF", "PERCENT_OFF", deal["off_percent"]
    elif deal.get("off_amount"):
        disc, dtype, dval = f"${deal['off_amount']:.2f} OFF", "DOLLAR_OFF", deal["off_amount"]
    else:
        disc, dtype, dval = "Promo code", "OTHER", 0
    return {
        "id": f"engine-promo-{deal.get('deal_id', '')[:16]}",
        "storeName": sname,
        "storeSlug": sid,
        "storeLogo": logo,
        "storeUrl": f"https://{sdomain}",
        "code": code,
        "discount": disc,
        "discountType": dtype,
        "discountValue": dval,
        "description": (deal.get("title") or "")[:300],
        "lastVerified": (f"Observed {_observed(deal)[:10]} (not checkout-tested)"
                         if _observed(deal) else
                         "Not verified — no observation date on file"),
        "observedAt": _observed(deal) or None,
        "lastVerifiedTimestamp": _observed_ms(deal),
        "verificationStatus": "UNVERIFIED",
        "verificationSource": "COMMUNITY_SUBMISSION",
        "isStaffPick": False,
    }


def main() -> int:
    ap = argparse.ArgumentParser(description="Export engine output for Snagz")
    ap.add_argument("--deals", default="output/deals.json")
    ap.add_argument("--stacks", default="output/stacks.json")
    ap.add_argument("--out", required=True)
    args = ap.parse_args()

    deals_raw = json.loads(Path(args.deals).read_text())
    stacks_raw = []
    sp = Path(args.stacks)
    if sp.exists():
        stacks_raw = json.loads(sp.read_text())

    now = datetime.now(timezone.utc)
    now_iso = now.isoformat().replace("+00:00", "Z")
    now_ms = int(now.timestamp() * 1000)

    deals = [deal_to_snagz(d, now_iso) for d in deals_raw]
    for s in stacks_raw:
        sd = stack_to_snagz(s, now_iso)
        if sd:
            deals.append(sd)
    promos = [p for d in deals_raw if (p := promo_to_snagz(d, now_ms))]

    payload = {
        "generatedAt": now_iso,
        "generator": "coupon-engine/export_snagz.py",
        "counts": {"deals": len(deals), "promoCodes": len(promos)},
        "deals": deals,
        "promoCodes": promos,
    }
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(payload, indent=2))
    print(f"wrote {out}: {len(deals)} deals, {len(promos)} promo codes")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
