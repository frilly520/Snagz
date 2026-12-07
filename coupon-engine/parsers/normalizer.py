"""Brand extraction, product canonicalization, category tagging, dedupe,
and cross-source product linking (rapidfuzz token_set_ratio >= 85).
"""
from __future__ import annotations

import re
from typing import Dict, List, Tuple

from rapidfuzz import fuzz

from schema import CouponDeal

# Ordered longest-first so "Dove Men+Care" beats "Dove".
KNOWN_BRANDS = [
    "Dove Men+Care", "Old Spice", "Tide Pods", "Arm & Hammer", "Olay",
    "Nivea Men", "Head & Shoulders", "Colgate", "Crest", "Oral-B",
    "Gillette", "Schick", "Pantene", "Garnier", "L'Oreal", "Loreal",
    "Maybelline", "Revlon", "Covergirl", "Neutrogena", "Aveeno",
    "Cetaphil", "CeraVe", "Eucerin", "Vaseline", "Nivea", "Dove",
    "Axe", "Suave", "Tresemme", "Herbal Essences", " Aussie",
    "Tide", "Gain", "Downy", "Bounce", "Persil", "All", "OxiClean",
    "Clorox", "Lysol", "Mr. Clean", "Dawn", "Cascade", "Finish",
    "Febreze", "Swiffer", "Bounty", "Charmin", "Cottonelle", "Kleenex",
    "Pampers", "Huggies", "Luvs", "Enfamil", "Similac", "Gerber",
    "Tylenol", "Advil", "Aleve", "Bayer", "Pepto-Bismol", "Tums",
    "Nature Made", "Centrum", "One A Day", "Vitafusion",
    "Gatorade", "Coca-Cola", "Pepsi", "Kellogg's", "General Mills",
    "Quaker", "Nature Valley", "Betty Crocker", "Pillsbury",
    "Heinz", "Kraft", "Jif", "Folgers", "Maxwell House", "Starbucks",
    "Duracell", "Energizer", "Amazon", "Apple", "Samsung", "LEGO",
    "Hanes", "Fruit of the Loom",
]
KNOWN_BRANDS = [b.strip() for b in KNOWN_BRANDS]

CATEGORY_KEYWORDS: List[Tuple[str, List[str]]] = [
    ("baby", ["diaper", "wipe", "formula", "baby", "infant", "pampers", "huggies"]),
    ("health_pharmacy", ["vitamin", "supplement", "pain relief", "allergy",
                          "cold", "flu", "medicine", "pharmacy", "bandage",
                          "tylenol", "advil", "probiotic", "melatonin"]),
    ("personal_care", ["shampoo", "conditioner", "body wash", "deodorant",
                       "toothpaste", "toothbrush", "mouthwash", "razor",
                       "shave", "soap", "lotion", "skincare", "makeup",
                       "lipstick", "foundation", "hair color", "antiperspirant"]),
    ("household", ["laundry", "detergent", "dish", "cleaner", "disinfect",
                   "paper towel", "toilet paper", "trash bag", "bleach",
                   "fabric softener", "air freshener", "batteries", "battery"]),
    ("food_grocery", ["cereal", "coffee", "snack", "granola", "pasta",
                      "sauce", "frozen", "yogurt", "cheese", "milk", "juice",
                      "soda", "water bottle", "candy", "cookie", "cracker",
                      "peanut butter", "oatmeal", "soup"]),
    ("electronics", ["headphone", "earbud", "charger", "cable", "speaker",
                     "tv", "laptop", "tablet", "phone case", "smart watch"]),
    ("apparel", ["shirt", "pants", "shoes", "socks", "underwear", "jacket",
                 "dress", "hoodie", "leggings"]),
]

STOPWORDS = {
    "the", "a", "an", "any", "with", "and", "or", "for", "off", "save",
    "get", "buy", "now", "only", "select", "selected", "varieties",
    "ct", "oz", "fl", "lb", "pack", "count", "ea", "each",
}


def extract_brand(title: str) -> str:
    low = f" {title.lower()} "
    for brand in KNOWN_BRANDS:
        if f" {brand.lower()} " in low or low.strip().startswith(brand.lower()):
            return brand
    # Fallback: first capitalized token sequence of the raw title
    m = re.match(r"^([A-Z][A-Za-z&'+]*(?:\s+[A-Z][A-Za-z&'+]*)?)", title.strip())
    return m.group(1) if m else ""


def canonicalize(title: str) -> str:
    """Lowercase, strip prices/promo noise, collapse to product words."""
    t = title.lower()
    t = re.sub(r"\$\s*\d+(?:\.\d{1,2})?", " ", t)          # prices
    t = re.sub(r"\b\d+\s*%\s*off\b", " ", t)
    t = re.sub(r"\b(bogo|coupon|deal|sale|clip|digital|with card|extrabucks?.*)$", " ", t)
    t = re.sub(r"[^a-z0-9+&' ]", " ", t)
    words = [w for w in t.split() if w not in STOPWORDS and len(w) > 1]
    return " ".join(words[:12]).strip()


def tag_category(title: str, brand: str = "") -> str:
    low = f"{title} {brand}".lower()
    for cat, kws in CATEGORY_KEYWORDS:
        if any(kw in low for kw in kws):
            return cat
    return "other"


def enrich_deal(deal: CouponDeal) -> CouponDeal:
    if not deal.brand:
        deal.brand = extract_brand(deal.title)
    deal.canonical_product = canonicalize(deal.title) or deal.canonical_product
    if deal.category == "other":
        deal.category = tag_category(deal.title, deal.brand)  # type: ignore[assignment]
    # net cost estimate when we know shelf price
    if deal.net_cost_est is None and deal.est_shelf_price is not None:
        cost = deal.est_shelf_price
        if deal.off_percent:
            cost -= cost * deal.off_percent / 100.0
        cost -= deal.off_amount
        deal.net_cost_est = round(max(cost, 0.0), 2)
    if deal.deal_type == "promo_code" and not deal.zip_code:
        deal.zip_code = "NATIONWIDE"
    return deal


def dedupe_deals(deals: List[CouponDeal]) -> List[CouponDeal]:
    """Drop exact deal_id duplicates, keeping the first occurrence."""
    seen: Dict[str, CouponDeal] = {}
    for d in deals:
        seen.setdefault(d.deal_id, d)
    return list(seen.values())


def products_match(a: CouponDeal, b: CouponDeal, threshold: int = 85) -> bool:
    if a.brand and b.brand and a.brand.lower() != b.brand.lower():
        return False
    score = fuzz.token_set_ratio(a.canonical_product, b.canonical_product)
    return score >= threshold


def group_by_product(deals: List[CouponDeal]) -> List[List[CouponDeal]]:
    """Group deals that refer to the same product (same store family or
    cross-store rebates) using fuzzy canonical-title matching >= 85."""
    groups: List[List[CouponDeal]] = []
    for deal in deals:
        placed = False
        for g in groups:
            if products_match(deal, g[0]):
                g.append(deal)
                placed = True
                break
        if not placed:
            groups.append([deal])
    return groups
