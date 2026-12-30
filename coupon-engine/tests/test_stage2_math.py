"""Stage 2 math-core tests for the Python stacker.

Run: python tests/test_stage2_math.py
Covers: threshold not met, expired coupon, percent-on-remainder,
receipt rebate not spendable as store currency in rolling plans,
min_qty honored, no invented shelf price, promo code stacking.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from parsers.normalizer import enrich_deal
from parsers.stacker import build_rolling_plans, build_stacks
from schema import CouponDeal


def deal(**kw):
    base = dict(store="CVS", source="cvs_direct",
                title="Dove Body Wash 22 oz", deal_type="weekly_ad_sale")
    base.update(kw)
    return enrich_deal(CouponDeal(**base))


def test_threshold_not_met():
    stacks = build_stacks([
        deal(est_shelf_price=6.00),
        deal(title="Dove Body Wash Spend $30 Get $10 ExtraBucks",
             deal_type="reward_threshold", min_spend=30.00,
             reward_earned=10.00, reward_type="ExtraBucks"),
    ])
    assert stacks, "expected a stack"
    top = stacks[0]
    assert top.delayed_store_rewards == 0.0, top
    assert top.checkout_today == 6.00 and top.true_net_cost == 6.00, top
    assert any("EXCLUDED" in c for c in top.components), top.components
    print("threshold not met: OK")


def test_expired_coupon_excluded():
    stacks = build_stacks([
        deal(est_shelf_price=6.00),
        deal(title="Dove Body Wash $5 off", deal_type="manufacturer_coupon",
             off_amount=5.00, expires_at="2020-01-01"),
    ])
    assert stacks
    assert stacks[0].total_coupons_off == 0.0, stacks[0]
    assert stacks[0].checkout_today == 6.00, stacks[0]
    print("expired coupon: OK")


def test_percent_on_remainder():
    # $10 shelf, $4 flat store coupon, then 50% promo on the $6 remainder
    # = $3 more, checkout $3. (Percent on full shelf would wrongly give $1.)
    stacks = build_stacks([
        deal(est_shelf_price=10.00),
        deal(title="Dove Body Wash 22 oz $4 off", deal_type="store_coupon", off_amount=4.00),
        deal(title="Dove Body Wash 22 oz 50% off code", deal_type="promo_code",
             off_percent=50.0, promo_code="HALF50", source="retailmenot"),
    ])
    assert stacks
    assert stacks[0].checkout_today == 3.00, stacks[0]
    assert any("promo code" in c for c in stacks[0].components)
    print("percent on remainder + promo code: OK")


def test_min_qty_and_no_invented_shelf():
    # min_qty 2 doubles the shelf total.
    stacks = build_stacks([
        deal(est_shelf_price=5.00),
        deal(title="Dove Body Wash 22 oz $3 off 2", deal_type="manufacturer_coupon",
             off_amount=3.00, min_qty=2),
    ])
    assert stacks and stacks[0].qty == 2, stacks
    assert stacks[0].total_shelf_price == 10.00, stacks[0]
    assert stacks[0].checkout_today == 7.00, stacks[0]

    # Threshold with no priced sale: no stack, shelf never invented
    # from min_spend.
    stacks = build_stacks([
        deal(title="Dove Spend $30 Get $10 ExtraBucks",
             deal_type="reward_threshold", min_spend=30.00,
             reward_earned=10.00, reward_type="ExtraBucks"),
        deal(title="Dove Body Wash 22 oz $2 off", deal_type="manufacturer_coupon",
             off_amount=2.00),
    ])
    assert stacks == [], stacks
    print("min_qty / no invented shelf: OK")


def test_rebate_not_spendable_in_rolling():
    # Earner: $6 shelf, $2 coupon, $1.50 Ibotta rebate, NO store reward.
    # A rolling plan must not spend the rebate on transaction 2.
    deals = [
        deal(est_shelf_price=6.00),
        deal(title="Dove Body Wash $2 off", deal_type="manufacturer_coupon",
             off_amount=2.00),
        deal(store="Other", source="ibotta",
             title="Dove body wash 22oz cash back",
             deal_type="rebate_cashback", reward_earned=1.50,
             reward_type="Ibotta Cash"),
        deal(title="Tide Laundry Detergent", est_shelf_price=5.00),
    ]
    plans = build_rolling_plans(deals)
    for plan in plans:
        for step in plan.steps[1:]:
            assert step.rewards_applied == 0.0, plan
    print(f"rebate not spendable: OK ({len(plans)} plans, none spend rebate)")

    # With a real store reward, rolling does apply it.
    deals.append(deal(
        title="Dove Body Wash Spend $6 Get $4 ExtraBucks",
        deal_type="reward_threshold", min_spend=6.00,
        reward_earned=4.00, reward_type="ExtraBucks"))
    plans = build_rolling_plans(deals)
    assert any(s.rewards_applied > 0 for p in plans for s in p.steps[1:]), plans
    for plan in plans:
        assert plan.total_receipt_rebates >= 0
    print("store rewards do roll: OK")


if __name__ == "__main__":
    test_threshold_not_met()
    test_expired_coupon_excluded()
    test_percent_on_remainder()
    test_min_qty_and_no_invented_shelf()
    test_rebate_not_spendable_in_rolling()
    print("ALL STAGE2 MATH TESTS PASSED")
