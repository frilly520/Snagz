"""Regex + heuristic parser for coupon fine print.

Turns strings like:
  "$3.00 off 2"                       -> off_amount=3, min_qty=2
  "Spend $20 Get $5 ExtraBucks"       -> min_spend=20, reward_earned=5, reward_type=ExtraBucks
  "Buy 1 Get 1 50% off"               -> off_percent=50 (on 2nd), bogo=True
  "Save 20% with code SAVE20"         -> off_percent=20, promo_code=SAVE20
  "$5.00 off any ONE (1) Dove ..."    -> off_amount=5, min_qty=1
  "excludes trial/travel sizes"       -> exclusions=[...]
into structured numeric fields that merge onto a CouponDeal.
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import List, Optional

MONEY = r"\$?\s*(\d+(?:\.\d{1,2})?)"

REWARD_NAMES = [
    (r"extrabucks", "ExtraBucks"),
    (r"walgreens\s*cash", "Walgreens Cash"),
    (r"register\s*rewards?", "Register Rewards"),
    (r"target\s*circle\s*(earnings|bonus)?", "Target Circle Earnings"),
    (r"walmart\s*cash", "Walmart Cash"),
    (r"ibotta\s*cash", "Ibotta Cash"),
    (r"fetch\s*points", "Fetch Points"),
    (r"\bkicks?\b", "Shopkick Kicks"),
    (r"cash\s*back", "Cash Back"),
]


@dataclass
class FinePrintResult:
    off_amount: float = 0.0
    off_percent: float = 0.0
    min_qty: int = 1
    min_spend: float = 0.0
    reward_earned: float = 0.0
    reward_type: Optional[str] = None
    promo_code: Optional[str] = None
    bogo: bool = False
    bogo_percent: float = 0.0
    shelf_price: Optional[float] = None
    exclusions: List[str] = field(default_factory=list)
    limit: Optional[int] = None


def _reward_type(text_low: str) -> Optional[str]:
    for pat, name in REWARD_NAMES:
        if re.search(pat, text_low):
            return name
    return None


def parse_fine_print(text: str, title: str = "") -> FinePrintResult:
    """Parse a fine-print / offer string. Title is searched too when given."""
    r = FinePrintResult()
    blob = f"{title} {text or ''}".strip()
    low = blob.lower()
    if not blob:
        return r

    # --- Spend $X Get $Y [Reward] -------------------------------------------
    m = re.search(
        rf"(?:spend|buy)\s+{MONEY}\s*(?:or\s+more\s+)?(?:get|earn|receive)\s+{MONEY}",
        low)
    if m:
        r.min_spend = float(m.group(1))
        r.reward_earned = float(m.group(2))
        r.reward_type = _reward_type(low)

    # --- Get $Y [Reward] when you buy N -------------------------------------
    if not r.reward_earned:
        m = re.search(
            rf"get\s+{MONEY}\s+([a-z ]*?)(?:when you buy|on|with (?:the )?purchase)",
            low)
        if m:
            r.reward_earned = float(m.group(1))
            r.reward_type = _reward_type(low)

    # --- Earn $Y back / cash back -------------------------------------------
    if not r.reward_earned:
        m = re.search(rf"{MONEY}\s*(?:cash\s*back|back\b)", low)
        if m and ("cash" in low or "ibotta" in low or "rebate" in low):
            r.reward_earned = float(m.group(1))
            r.reward_type = _reward_type(low) or "Cash Back"

    # --- BOGO ----------------------------------------------------------------
    m = re.search(r"buy\s*(?:one|1)\s*,?\s*get\s*(?:one|1|the\s*second)?\s*(\d{1,3})?\s*%?\s*(?:off|free)?", low)
    if m and ("bogo" in low or "buy" in low and "get" in low):
        r.bogo = True
        if m.group(1):
            r.bogo_percent = float(m.group(1))
        elif "free" in low:
            r.bogo_percent = 100.0
    if "bogo" in low:
        r.bogo = True
        pm = re.search(r"bogo\s*(\d{1,3})\s*%", low)
        if pm:
            r.bogo_percent = float(pm.group(1))

    # --- $X off [Y / any N] ---------------------------------------------------
    m = re.search(rf"{MONEY}\s*(?:off|/)\s*(?:any\s+)?(?:(\d+|one|two|three)\b)?", low)
    if m and ("off" in low or "/" in blob):
        amt = float(m.group(1))
        # Guard: don't read a shelf price like "$5.99" as $5.99 off unless 'off' present
        if "off" in low or re.search(rf"{MONEY}\s*/", blob):
            r.off_amount = amt
            q = m.group(2)
            if q:
                r.min_qty = {"one": 1, "two": 2, "three": 3}.get(q, None) or int(q)

    # --- % off ----------------------------------------------------------------
    m = re.search(r"(\d{1,3})\s*%\s*off", low) or \
        re.search(r"(?:save|extra|additional)\s+(\d{1,3})\s*%", low)
    if m:
        r.off_percent = float(m.group(1))

    # --- Promo code -------------------------------------------------------------
    m = re.search(r"(?:code|promo|coupon)\s*[:\-]?\s*([A-Z][A-Z0-9]{3,19})\b", blob)
    if not m:
        m = re.search(r"\buse\s+([A-Z][A-Z0-9]{3,19})\b", blob)
    if m:
        cand = m.group(1)
        if cand not in {"SAVE", "CODE", "WITH", "WHEN", "YOUR", "FREE"}:
            r.promo_code = cand

    # --- Shelf / sale price: "now $5.99", "for $5.99", "only $5.99", "$5.99" standalone
    m = re.search(rf"(?:now|only|just|for|sale:?|was\s+\S+\s+now)\s+{MONEY}\b", low)
    if not m:
        m = re.search(rf"(?<![\w$.]){MONEY}\s*(?:each|ea\.)", low)
    if m:
        try:
            r.shelf_price = float(m.group(1))
        except (TypeError, ValueError):
            pass

    # --- Limit ------------------------------------------------------------------
    m = re.search(r"limit\s*(?:of\s*)?(\d+)", low)
    if m:
        r.limit = int(m.group(1))

    # --- Exclusions ---------------------------------------------------------------
    for pat in [r"excludes?\s+([^.;]+)", r"not\s+valid\s+on\s+([^.;]+)",
                r"excludes?\s+.*?(trial|travel)[^.;]*"]:
        for em in re.finditer(pat, low):
            r.exclusions.append(em.group(0).strip()[:120])
    if "trial" in low or "travel size" in low:
        if not any("trial" in e for e in r.exclusions):
            r.exclusions.append("excludes trial/travel sizes")

    if r.reward_earned and not r.reward_type:
        r.reward_type = _reward_type(low)
    return r


def merge_into_deal(deal, text: str, title: str = ""):
    """Fill empty numeric fields on a CouponDeal from parsed fine print."""
    r = parse_fine_print(text, title=title)
    if deal.off_amount == 0 and r.off_amount:
        deal.off_amount = r.off_amount
    if deal.off_percent == 0 and r.off_percent:
        deal.off_percent = r.off_percent
    if r.min_qty > deal.min_qty:
        deal.min_qty = r.min_qty
    if deal.min_spend == 0 and r.min_spend:
        deal.min_spend = r.min_spend
    if deal.reward_earned == 0 and r.reward_earned:
        deal.reward_earned = r.reward_earned
    if not deal.reward_type and r.reward_type:
        deal.reward_type = r.reward_type
    if not deal.promo_code and r.promo_code:
        deal.promo_code = r.promo_code
    if deal.est_shelf_price is None and r.shelf_price is not None:
        deal.est_shelf_price = r.shelf_price
    if getattr(deal, "limit", None) is None and r.limit is not None:
        deal.limit = r.limit
    if r.exclusions and not getattr(deal, "exclusions", None):
        deal.exclusions = list(r.exclusions)
    if r.bogo and not getattr(deal, "bogo", False):
        deal.bogo = True
        deal.bogo_percent = r.bogo_percent
    if text and not deal.fine_print:
        deal.fine_print = text[:2000]
    return deal
