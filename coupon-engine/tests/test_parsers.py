"""Unit tests for fine_print, normalizer, and stacker using hand-written
sample deal strings. Run: python tests/test_parsers.py
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from parsers.fine_print import parse_fine_print
from parsers.normalizer import (canonicalize, dedupe_deals, enrich_deal,
                                extract_brand, group_by_product)
from parsers.stacker import build_rolling_plans, build_stacks
from schema import CouponDeal


def test_fine_print():
    r = parse_fine_print("$3.00 off 2 Old Spice body wash")
    assert r.off_amount == 3.0 and r.min_qty == 2, r

    r = parse_fine_print("Spend $20 Get $5 ExtraBucks on beauty products")
    assert r.min_spend == 20.0 and r.reward_earned == 5.0, r
    assert r.reward_type == "ExtraBucks", r

    r = parse_fine_print("Buy 1 Get 1 50% off all shampoo")
    assert r.bogo and r.bogo_percent == 50.0, r

    r = parse_fine_print("Save 20% with code SAVE20 at checkout, excludes trial sizes")
    assert r.off_percent == 20.0 and r.promo_code == "SAVE20", r
    assert any("trial" in e for e in r.exclusions), r

    r = parse_fine_print("Get $1.50 cash back via Ibotta when you buy 1")
    assert r.reward_earned == 1.50, r

    r = parse_fine_print("$2.00 off any ONE (1) Dove product")
    assert r.off_amount == 2.0 and r.min_qty == 1, r
    print("fine_print: OK")


def test_normalizer():
    assert extract_brand("Dove Body Wash 22 oz") == "Dove"
    assert extract_brand("Old Spice Deodorant 2-pack") == "Old Spice"
    a = canonicalize("Dove Body Wash, 22 fl oz — Only $5.99!")
    b = canonicalize("Dove body wash 22oz")
    groups = group_by_product([
        enrich_deal(CouponDeal(store="CVS", source="cvs_direct",
                               title="Dove Body Wash 22 oz",
                               deal_type="weekly_ad_sale")),
        enrich_deal(CouponDeal(store="CVS", source="ibotta",
                               title="Dove body wash 22oz",
                               deal_type="rebate_cashback")),
        enrich_deal(CouponDeal(store="Walgreens", source="walgreens_direct",
                               title="Tide Laundry Detergent 92 oz",
                               deal_type="weekly_ad_sale")),
    ])
    sizes = sorted(len(g) for g in groups)
    assert sizes == [1, 2], f"expected a 2-group and a 1-group, got {sizes}"

    d1 = CouponDeal(store="CVS", source="cvs_direct", title="Same Deal",
                    deal_type="store_coupon", off_amount=1.0)
    d2 = CouponDeal(store="CVS", source="cvs_direct", title="Same Deal",
                    deal_type="store_coupon", off_amount=1.0)
    assert d1.deal_id == d2.deal_id
    assert len(dedupe_deals([d1, d2])) == 1
    print("normalizer: OK")


def test_stacker_moneymaker():
    deals = [
        enrich_deal(CouponDeal(
            store="CVS", source="cvs_direct",
            title="Dove Body Wash 22 oz", deal_type="weekly_ad_sale",
            est_shelf_price=6.00)),
        enrich_deal(CouponDeal(
            store="CVS", source="cvs_direct",
            title="Dove Body Wash 22 oz $2 off", deal_type="manufacturer_coupon",
            off_amount=2.00)),
        enrich_deal(CouponDeal(
            store="CVS", source="ibotta",
            title="Dove body wash 22oz cash back", deal_type="rebate_cashback",
            reward_earned=1.50, reward_type="Ibotta Cash")),
        enrich_deal(CouponDeal(
            store="CVS", source="cvs_direct",
            title="Dove Body Wash Spend $6 Get $4 ExtraBucks",
            deal_type="reward_threshold", min_spend=6.00,
            reward_earned=4.00, reward_type="ExtraBucks")),
    ]
    stacks = build_stacks(deals)
    assert stacks, "expected at least one stack"
    top = stacks[0]
    # shelf 6.00 - 2.00 coupon = 4.00 checkout today. Delayed value is
    # 4.00 store ExtraBucks + 1.50 Ibotta receipt rebate = 5.50, kept
    # separate: total_rewards_earned is store rewards only.
    assert top.out_of_pocket == 4.00 and top.checkout_today == 4.00, top
    assert top.delayed_store_rewards == 4.00, top
    assert top.delayed_receipt_rebates == 1.50, top
    assert top.total_rewards_earned == 4.00, top
    assert top.delayed_value == 5.50 and top.true_net_cost == -1.50, top
    assert top.is_moneymaker and top.net_final_cost == -1.50, top
    assert not top.is_freebie, top  # checkout today is $4, not free
    print(f"stacker moneymaker: OK (OOP ${top.out_of_pocket}, "
          f"rewards ${top.total_rewards_earned}, net ${top.net_final_cost})")

    plans = build_rolling_plans(deals + [
        enrich_deal(CouponDeal(
            store="CVS", source="cvs_direct",
            title="Dove Body Wash 22 oz", deal_type="weekly_ad_sale",
            est_shelf_price=6.00)),
    ])
    print(f"stacker rolling plans from sample set: {len(plans)}")


if __name__ == "__main__":
    test_fine_print()
    test_normalizer()
    test_stacker_moneymaker()
    print("ALL PARSER TESTS PASSED")
