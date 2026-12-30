"""Universal deal / stack / rolling-plan schema (Pydantic v2).

CouponDeal is the single normalized record every scraper produces.
deal_id is deterministic: SHA-256 of
    store + canonical_title + deal_type + str(discount_value) + str(expires_at)
where discount_value = off_amount if set else off_percent, and canonical_title
is the canonical_product when present, else the cleaned title.
"""
from __future__ import annotations

import hashlib
from datetime import datetime, timezone
from typing import List, Literal, Optional

from pydantic import BaseModel, Field, computed_field, field_validator, model_validator

Store = Literal[
    "CVS", "Walgreens", "Target", "Walmart", "Online",
    "Kroger", "Dollar General", "Dollar Tree", "Amazon", "Other",
]

Source = Literal[
    "cvs_direct", "walgreens_direct", "target_circle", "walmart_cash",
    "ibotta", "fetch", "shopkick", "checkout51",
    "krazy_coupon_lady", "hip2save", "free_stuff_finder", "slickdeals",
    "retailmenot", "flipp_circular",
]

Category = Literal[
    "personal_care", "household", "food_grocery", "baby",
    "health_pharmacy", "electronics", "apparel", "other",
]

DealType = Literal[
    "manufacturer_coupon", "store_coupon", "promo_code", "rebate_cashback",
    "weekly_ad_sale", "reward_threshold", "glitch_price_drop",
]

DEFAULT_ZIP = "50023"
NATIONWIDE = "NATIONWIDE"


def make_deal_id(store: str, canonical_title: str, deal_type: str,
                 discount_value: float, expires_at: Optional[str]) -> str:
    raw = f"{store}|{canonical_title}|{deal_type}|{discount_value}|{expires_at}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


class CouponDeal(BaseModel):
    store: str = "Other"
    source: Source
    title: str
    canonical_product: str = ""
    brand: str = ""
    category: Category = "other"
    deal_type: DealType
    zip_code: str = DEFAULT_ZIP

    promo_code: Optional[str] = None
    off_amount: float = 0.0
    off_percent: float = 0.0
    min_qty: int = 1
    min_spend: float = 0.0
    reward_earned: float = 0.0
    reward_type: Optional[str] = None

    # Fine-print terms (parsed in parsers/fine_print.py, merged onto deal)
    limit: Optional[int] = None
    exclusions: List[str] = Field(default_factory=list)
    bogo: bool = False
    bogo_percent: float = 0.0

    est_shelf_price: Optional[float] = None
    net_cost_est: Optional[float] = None
    fine_print: str = ""
    expires_at: Optional[str] = None  # ISO 8601
    source_url: str = ""
    clip_url: Optional[str] = None
    is_active: bool = True
    scraped_at: str = Field(
        default_factory=lambda: datetime.now(timezone.utc).isoformat())

    @field_validator("title", mode="before")
    @classmethod
    def _clean_title(cls, v):
        return " ".join(str(v or "").split()).strip()

    @model_validator(mode="after")
    def _fill_canonical(self):
        if not self.canonical_product:
            self.canonical_product = self.title
        return self

    @property
    def discount_value(self) -> float:
        return self.off_amount if self.off_amount else self.off_percent

    @property
    def out_of_pocket_cost(self) -> float:
        """Best estimate of cash out of pocket for one unit/transaction."""
        if self.net_cost_est is not None:
            return max(self.net_cost_est, 0.0)
        if self.est_shelf_price is not None:
            cost = self.est_shelf_price
            if self.off_percent:
                cost -= cost * (self.off_percent / 100.0)
            cost -= self.off_amount
            return max(cost, 0.0)
        return 0.0

    @computed_field
    @property
    def deal_id(self) -> str:
        return make_deal_id(self.store, self.canonical_product, self.deal_type,
                            self.discount_value, self.expires_at)

    @computed_field
    @property
    def is_moneymaker(self) -> bool:
        return self.reward_earned > self.out_of_pocket_cost and self.reward_earned > 0


class StackedScenario(BaseModel):
    """One transaction combining compatible deals on the same product/store."""
    stack_id: str = ""
    store: str
    zip_code: str = DEFAULT_ZIP
    product: str
    brand: str = ""
    category: Category = "other"
    deal_ids: List[str] = Field(default_factory=list)
    components: List[str] = Field(default_factory=list)  # human-readable lines
    qty: int = 1
    total_shelf_price: float = 0.0
    total_coupons_off: float = 0.0
    out_of_pocket: float = 0.0
    # Stage 2 split: checkout today vs delayed value. Store rewards are
    # spendable at that store later; receipt rebates (Ibotta/Fetch) are
    # cash back from a third party and are NOT store currency.
    checkout_today: float = 0.0
    delayed_store_rewards: float = 0.0
    delayed_receipt_rebates: float = 0.0
    delayed_value: float = 0.0
    true_net_cost: float = 0.0
    total_rewards_earned: float = 0.0  # store rewards only (compat)
    net_final_cost: float = 0.0        # == true_net_cost (compat)
    is_moneymaker: bool = False
    is_freebie: bool = False

    @model_validator(mode="after")
    def _fill_id(self):
        if not self.stack_id:
            raw = f"{self.store}|{self.product}|{'|'.join(sorted(self.deal_ids))}|{self.qty}"
            self.stack_id = hashlib.sha256(raw.encode("utf-8")).hexdigest()[:24]
        self.checkout_today = round(self.out_of_pocket, 2)
        self.delayed_value = round(
            self.delayed_store_rewards + self.delayed_receipt_rebates, 2)
        self.total_rewards_earned = round(self.delayed_store_rewards, 2)
        self.true_net_cost = round(self.checkout_today - self.delayed_value, 2)
        self.net_final_cost = self.true_net_cost
        self.is_moneymaker = self.delayed_value > self.checkout_today and self.delayed_value > 0
        self.is_freebie = self.checkout_today <= 0.0
        return self


class RollingStep(BaseModel):
    step: int
    description: str
    deal_ids: List[str] = Field(default_factory=list)
    shelf_price: float = 0.0
    coupons_off: float = 0.0
    rewards_applied: float = 0.0   # rewards from earlier steps spent here
    cash_out_of_pocket: float = 0.0
    rewards_earned: float = 0.0  # store rewards only; these can roll
    receipt_rebates_earned: float = 0.0  # delayed cash back; never rolls
    reward_type: Optional[str] = None


class RollingTransactionPlan(BaseModel):
    """Multi-transaction plan: rewards earned in step N fund step N+1."""
    plan_id: str = ""
    store: str
    zip_code: str = DEFAULT_ZIP
    reward_type: Optional[str] = None
    steps: List[RollingStep] = Field(default_factory=list)
    total_shelf_price: float = 0.0
    total_cash_oop: float = 0.0
    total_rewards_earned: float = 0.0  # store rewards only
    total_receipt_rebates: float = 0.0
    total_value: float = 0.0       # shelf value obtained
    net_final_cost: float = 0.0    # cash OOP - leftover rewards
    summary: str = ""

    @model_validator(mode="after")
    def _fill_id(self):
        if not self.plan_id and self.steps:
            ids = "|".join(d for s in self.steps for d in s.deal_ids)
            raw = f"{self.store}|{ids}"
            self.plan_id = hashlib.sha256(raw.encode("utf-8")).hexdigest()[:24]
        return self
