"""Stacking engine.

Single-transaction stacks: for one product at one store, combine
  weekly_ad_sale (sets shelf price) + manufacturer_coupon + store_coupon
  + rebate_cashback (Ibotta/Fetch/Checkout51) + reward_threshold
into a StackedScenario.

Rolling plans: chain reward_threshold / reward-earning stacks so the
rewards from Transaction 1 pay down Transaction 2 (and 3).
"""
from __future__ import annotations

from itertools import combinations
from typing import Dict, List, Optional

from schema import (CouponDeal, RollingStep, RollingTransactionPlan,
                    StackedScenario)
from parsers.normalizer import group_by_product

STACKABLE = {"manufacturer_coupon", "store_coupon", "rebate_cashback"}


def _best_by_type(deals: List[CouponDeal], deal_type: str) -> Optional[CouponDeal]:
    cands = [d for d in deals if d.deal_type == deal_type]
    if not cands:
        return None
    return max(cands, key=lambda d: (d.off_amount + d.reward_earned,
                                     (d.est_shelf_price or 0) * d.off_percent / 100))


def build_stacks(deals: List[CouponDeal], zip_code: str = "50023",
                 max_stacks: int = 200) -> List[StackedScenario]:
    stacks: List[StackedScenario] = []
    for group in group_by_product([d for d in deals if d.is_active]):
        # Group per store: coupons only stack at their own store; rebates are
        # store-agnostic and can join any store's group for the same product.
        stores = {d.store for d in group if d.deal_type != "rebate_cashback"}
        if not stores:
            stores = {"Other"}
        for store in stores:
            local = [d for d in group
                     if d.store == store or d.deal_type == "rebate_cashback"]
            sale = _best_by_type(local, "weekly_ad_sale")
            thresh = _best_by_type(local, "reward_threshold")
            parts = [d for d in (sale, thresh) if d]
            parts += [b for b in (_best_by_type(local, t) for t in STACKABLE) if b]
            # A stack needs at least a priced sale or 2+ savings components.
            priced = sale is not None and sale.est_shelf_price
            if not parts or (len(parts) < 2 and not priced and not thresh):
                continue
            shelf = 0.0
            if sale and sale.est_shelf_price:
                shelf = sale.est_shelf_price
            elif thresh and thresh.min_spend:
                shelf = thresh.min_spend
            coupons_off = 0.0
            rewards = 0.0
            components: List[str] = []
            for d in parts:
                components.append(f"{d.deal_type}: {d.title} [{d.source}]")
                if d.deal_type in ("manufacturer_coupon", "store_coupon"):
                    off = d.off_amount
                    if d.off_percent and shelf:
                        off += shelf * d.off_percent / 100.0
                    coupons_off += off
                elif d.deal_type == "rebate_cashback":
                    rewards += d.reward_earned if d.reward_earned else d.off_amount
                elif d.deal_type == "reward_threshold":
                    rewards += d.reward_earned
            if thresh and not shelf:
                shelf = thresh.min_spend
            oop = max(shelf - coupons_off, 0.0)
            ref = sale or thresh or parts[0]
            stacks.append(StackedScenario(
                store=store, zip_code=zip_code, product=ref.canonical_product,
                brand=ref.brand, category=ref.category,
                deal_ids=[d.deal_id for d in parts], components=components,
                qty=1, total_shelf_price=round(shelf, 2),
                total_coupons_off=round(coupons_off, 2),
                out_of_pocket=round(oop, 2),
                total_rewards_earned=round(rewards, 2),
            ))
    stacks.sort(key=lambda s: (s.net_final_cost, s.out_of_pocket))
    return stacks[:max_stacks]


def build_rolling_plans(deals: List[CouponDeal], zip_code: str = "50023",
                        max_budget_oop: float = 50.0,
                        max_plans: int = 50) -> List[RollingTransactionPlan]:
    """Chain: step 1 = a reward-earning stack; step 2/3 = other stacks at the
    same store whose OOP is paid down by the rewards already earned."""
    stacks = build_stacks(deals, zip_code=zip_code, max_stacks=300)
    by_store: Dict[str, List[StackedScenario]] = {}
    for s in stacks:
        by_store.setdefault(s.store, []).append(s)

    plans: List[RollingTransactionPlan] = []
    for store, ss in by_store.items():
        earners = [s for s in ss if s.total_rewards_earned > 0]
        spenders = sorted(ss, key=lambda s: s.out_of_pocket)
        for e in earners:
            if e.out_of_pocket > max_budget_oop:
                continue
            for combo_len in (1, 2):
                for combo in combinations([s for s in spenders if s is not e],
                                           combo_len):
                    steps: List[RollingStep] = []
                    rewards_bank = 0.0
                    total_oop = 0.0
                    total_shelf = 0.0
                    # Step 1: earner
                    steps.append(RollingStep(
                        step=1, description=f"Earn: {e.product}",
                        deal_ids=e.deal_ids, shelf_price=e.total_shelf_price,
                        coupons_off=e.total_coupons_off, rewards_applied=0.0,
                        cash_out_of_pocket=e.out_of_pocket,
                        rewards_earned=e.total_rewards_earned,
                        reward_type=None))
                    rewards_bank += e.total_rewards_earned
                    total_oop += e.out_of_pocket
                    total_shelf += e.total_shelf_price
                    ok = True
                    for i, sp in enumerate(combo, start=2):
                        applied = min(rewards_bank, sp.out_of_pocket)
                        cash = round(sp.out_of_pocket - applied, 2)
                        if total_oop + cash > max_budget_oop:
                            ok = False
                            break
                        rewards_bank = round(rewards_bank - applied
                                             + sp.total_rewards_earned, 2)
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
                            rewards_earned=sp.total_rewards_earned))
                    if not ok or len(steps) < 2:
                        continue
                    plans.append(RollingTransactionPlan(
                        store=store, zip_code=zip_code,
                        reward_type=e.components[0].split(":")[0] if False else None,
                        steps=steps,
                        total_shelf_price=round(total_shelf, 2),
                        total_cash_oop=round(total_oop, 2),
                        total_rewards_earned=round(sum(s.rewards_earned for s in steps), 2),
                        total_value=round(total_shelf, 2),
                        net_final_cost=round(total_oop - rewards_bank, 2),
                        summary=(f"{len(steps)} transactions at {store}: "
                                 f"${total_shelf:.2f} shelf value for "
                                 f"${total_oop:.2f} cash OOP"),
                    ))
        # keep the best few per store
    plans.sort(key=lambda p: (p.net_final_cost, p.total_cash_oop))
    return plans[:max_plans]
