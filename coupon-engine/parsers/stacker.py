"""Stacking engine.

Single-transaction stacks: for one product at one store, combine
  weekly_ad_sale (sets shelf price) + manufacturer_coupon + store_coupon
  + promo_code + rebate_cashback (Ibotta/Fetch/Checkout51)
  + reward_threshold
into a StackedScenario.

Stage 2 math rules (mirroring server/stackMath.ts):
  - Expired deals never stack.
  - Shelf price must be known; it is never invented from a threshold's
    min_spend. Quantity comes from the components' min_qty.
  - At most one manufacturer + one store coupon (best of each); percent
    coupons apply to the remainder after flat coupons.
  - Threshold rewards are gated on pre-coupon qualifying spend.
  - Checkout-today is separate from delayed value. Receipt rebates are
    delayed cash back, NOT store currency, and never fund rolling plans.
  - A promo code can void cashback-portal earnings; no portal value is
    counted here (no rates are invented), and the component line warns.

Rolling plans: chain reward_threshold / reward-earning stacks so the
STORE rewards from Transaction 1 pay down Transaction 2 (and 3).
"""
from __future__ import annotations

from datetime import datetime, timezone
from itertools import combinations
from typing import Dict, List, Optional

from schema import (CouponDeal, RollingStep, RollingTransactionPlan,
                    StackedScenario)
from parsers.normalizer import group_by_product

STACKABLE = {"manufacturer_coupon", "store_coupon", "promo_code",
             "rebate_cashback"}
# Receipt rebates with a generic store may join a stack at any store;
# a rebate tied to a specific store only joins that store's stack.
GENERIC_STORES = {"Other", "Online", ""}


def _is_expired(deal: CouponDeal, now: Optional[datetime] = None) -> bool:
    if not deal.expires_at:
        return False
    now = now or datetime.now(timezone.utc)
    raw = deal.expires_at.strip()
    try:
        if len(raw) == 10:  # date only: good through that day
            return raw < now.date().isoformat()
        dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt < now
    except ValueError:
        return False


def _best_by_type(deals: List[CouponDeal], deal_type: str) -> Optional[CouponDeal]:
    cands = [d for d in deals if d.deal_type == deal_type]
    if not cands:
        return None
    return max(cands, key=lambda d: (d.off_amount + d.reward_earned,
                                     (d.est_shelf_price or 0) * d.off_percent / 100))


def build_stacks(deals: List[CouponDeal], zip_code: str = "50023",
                 max_stacks: int = 200) -> List[StackedScenario]:
    stacks: List[StackedScenario] = []
    live = [d for d in deals if d.is_active and not _is_expired(d)]
    for group in group_by_product(live):
        # Group per store: coupons only stack at their own store; generic
        # rebates can join any store's group for the same product.
        stores = {d.store for d in group if d.deal_type != "rebate_cashback"}
        if not stores:
            stores = {"Other"}
        for store in stores:
            local = [d for d in group
                     if d.store == store
                     or (d.deal_type == "rebate_cashback"
                         and d.store in GENERIC_STORES | {store})]
            sale = _best_by_type(local, "weekly_ad_sale")
            thresh = _best_by_type(local, "reward_threshold")
            chosen = {t: _best_by_type(local, t) for t in STACKABLE}
            parts = [d for d in [sale, thresh, *chosen.values()] if d]
            # A stack needs at least a priced sale or 2+ savings components.
            priced = sale is not None and bool(sale.est_shelf_price)
            if not parts or (len(parts) < 2 and not priced and not thresh):
                continue
            # Shelf price must be known. Never invent it from min_spend:
            # without a price there is no honest checkout math.
            unit_shelf = sale.est_shelf_price if priced else None
            if not unit_shelf:
                continue
            qty = max([1] + [d.min_qty or 1 for d in parts])
            shelf = round(unit_shelf * qty, 2)

            components: List[str] = []
            # Flat coupons first (one manufacturer + one store), then
            # percent coupons on the remainder. Promo code counts as the
            # percent/amount layer, max one.
            flat_off = 0.0
            percent_coupons: List[CouponDeal] = []
            for t in ("manufacturer_coupon", "store_coupon", "promo_code"):
                d = chosen.get(t)
                if not d:
                    continue
                components.append(f"{d.deal_type}: {d.title} [{d.source}]")
                if d.off_amount:
                    flat_off += d.off_amount
                if d.off_percent:
                    percent_coupons.append(d)
            remainder = max(shelf - flat_off, 0.0)
            percent_off = 0.0
            for d in percent_coupons:
                cut = round(remainder * min(d.off_percent, 100.0) / 100.0, 2)
                percent_off += cut
                remainder = round(remainder - cut, 2)
            coupons_off = round(min(flat_off + percent_off, shelf), 2)
            checkout = round(max(shelf - coupons_off, 0.0), 2)

            if sale:
                components.insert(0, f"weekly_ad_sale: {sale.title} [{sale.source}]")

            # Delayed value, split: store rewards vs receipt rebates.
            store_rewards = 0.0
            receipt_rebates = 0.0
            if thresh:
                if shelf >= (thresh.min_spend or 0):
                    store_rewards += thresh.reward_earned
                    components.append(
                        f"reward_threshold: {thresh.title} [{thresh.source}]")
                else:
                    components.append(
                        f"reward_threshold EXCLUDED (spend ${shelf:.2f} < "
                        f"${thresh.min_spend:.2f} required): {thresh.title}")
            rebate = chosen.get("rebate_cashback")
            if rebate:
                receipt_rebates += rebate.reward_earned or rebate.off_amount
                components.append(
                    f"rebate_cashback: {rebate.title} [{rebate.source}] "
                    f"(delayed cash back, not store currency)")
            if chosen.get("promo_code"):
                components.append(
                    "note: promo code in stack may void cashback-portal "
                    "earnings (none counted)")

            ref = sale or thresh or parts[0]
            stacks.append(StackedScenario(
                store=store, zip_code=zip_code, product=ref.canonical_product,
                brand=ref.brand, category=ref.category,
                deal_ids=[d.deal_id for d in parts], components=components,
                qty=qty, total_shelf_price=shelf,
                total_coupons_off=coupons_off,
                out_of_pocket=checkout,
                delayed_store_rewards=round(store_rewards, 2),
                delayed_receipt_rebates=round(receipt_rebates, 2),
            ))
    stacks.sort(key=lambda s: (s.true_net_cost, s.checkout_today))
    return stacks[:max_stacks]


def build_rolling_plans(deals: List[CouponDeal], zip_code: str = "50023",
                        max_budget_oop: float = 50.0,
                        max_plans: int = 50) -> List[RollingTransactionPlan]:
    """Chain: step 1 = a store-reward-earning stack; step 2/3 = other
    stacks at the same store whose checkout is paid down by the STORE
    rewards already earned. Receipt rebates never enter the bank."""
    stacks = build_stacks(deals, zip_code=zip_code, max_stacks=300)
    by_store: Dict[str, List[StackedScenario]] = {}
    for s in stacks:
        by_store.setdefault(s.store, []).append(s)

    plans: List[RollingTransactionPlan] = []
    for store, ss in by_store.items():
        earners = [s for s in ss if s.delayed_store_rewards > 0]
        spenders = sorted(ss, key=lambda s: s.checkout_today)
        for e in earners:
            if e.checkout_today > max_budget_oop:
                continue
            for combo_len in (1, 2):
                for combo in combinations([s for s in spenders if s is not e],
                                           combo_len):
                    steps: List[RollingStep] = []
                    rewards_bank = 0.0  # store rewards only
                    total_oop = 0.0
                    total_shelf = 0.0
                    total_rebates = e.delayed_receipt_rebates
                    steps.append(RollingStep(
                        step=1, description=f"Earn: {e.product}",
                        deal_ids=e.deal_ids, shelf_price=e.total_shelf_price,
                        coupons_off=e.total_coupons_off, rewards_applied=0.0,
                        cash_out_of_pocket=e.checkout_today,
                        rewards_earned=e.delayed_store_rewards,
                        receipt_rebates_earned=e.delayed_receipt_rebates,
                        reward_type=None))
                    rewards_bank += e.delayed_store_rewards
                    total_oop += e.checkout_today
                    total_shelf += e.total_shelf_price
                    ok = True
                    for i, sp in enumerate(combo, start=2):
                        applied = min(rewards_bank, sp.checkout_today)
                        cash = round(sp.checkout_today - applied, 2)
                        if total_oop + cash > max_budget_oop:
                            ok = False
                            break
                        rewards_bank = round(rewards_bank - applied
                                             + sp.delayed_store_rewards, 2)
                        total_rebates = round(
                            total_rebates + sp.delayed_receipt_rebates, 2)
                        total_oop += cash
                        total_shelf += sp.total_shelf_price
                        steps.append(RollingStep(
                            step=i,
                            description=f"Roll rewards into: {sp.product}",
                            deal_ids=sp.deal_ids,
                            shelf_price=sp.total_shelf_price,
                            coupons_off=sp.total_coupons_off,
                            rewards_applied=round(applied, 2),
                            cash_out_of_pocket=cash,
                            rewards_earned=sp.delayed_store_rewards,
                            receipt_rebates_earned=sp.delayed_receipt_rebates))
                    if not ok or len(steps) < 2:
                        continue
                    plans.append(RollingTransactionPlan(
                        store=store, zip_code=zip_code,
                        reward_type=None,
                        steps=steps,
                        total_shelf_price=round(total_shelf, 2),
                        total_cash_oop=round(total_oop, 2),
                        total_rewards_earned=round(
                            sum(s.rewards_earned for s in steps), 2),
                        total_receipt_rebates=round(total_rebates, 2),
                        total_value=round(total_shelf, 2),
                        # True net: cash paid minus leftover store rewards
                        # and delayed receipt rebates (kept separate above).
                        net_final_cost=round(
                            total_oop - rewards_bank - total_rebates, 2),
                        summary=(f"{len(steps)} transactions at {store}: "
                                 f"${total_shelf:.2f} shelf value for "
                                 f"${total_oop:.2f} cash OOP"),
                    ))
    plans.sort(key=lambda p: (p.net_final_cost, p.total_cash_oop))
    return plans[:max_plans]
