"""Deal storage.

Default: async SQLite at output/deals.db via aiosqlite.
Optional: when DATABASE_URL is a postgres:// URL, PostgresStorage is used —
it requires the `asyncpg` driver; if asyncpg is not installed it raises a
clear error rather than silently falling back (no fake support).
"""
from __future__ import annotations

import json
import logging
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional

import aiosqlite

from schema import CouponDeal, RollingTransactionPlan, StackedScenario

log = logging.getLogger("coupon_engine.storage")

ROOT = Path(__file__).resolve().parent.parent
DB_PATH = ROOT / "output" / "deals.db"

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS deals (
    deal_id TEXT PRIMARY KEY,
    zip_code TEXT, store TEXT, source TEXT, title TEXT,
    canonical_product TEXT, brand TEXT, category TEXT, deal_type TEXT,
    promo_code TEXT, off_amount REAL, off_percent REAL, min_qty INTEGER,
    min_spend REAL, reward_earned REAL, reward_type TEXT,
    est_shelf_price REAL, net_cost_est REAL, is_moneymaker INTEGER,
    fine_print TEXT, expires_at TEXT, source_url TEXT, clip_url TEXT,
    is_active INTEGER, payload TEXT, scraped_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_deals_zip ON deals(zip_code);
CREATE INDEX IF NOT EXISTS idx_deals_store ON deals(store);
CREATE INDEX IF NOT EXISTS idx_deals_source ON deals(source);
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);
"""


class SQLiteStorage:
    def __init__(self, path: Path = DB_PATH):
        self.path = Path(path)
        self.path.parent.mkdir(parents=True, exist_ok=True)

    async def init(self):
        async with aiosqlite.connect(self.path) as db:
            await db.executescript(SCHEMA_SQL)
            await db.commit()

    async def upsert_deals(self, deals: List[CouponDeal]) -> int:
        if not deals:
            return 0
        rows = []
        for d in deals:
            payload = d.model_dump_json()
            rows.append((
                d.deal_id, d.zip_code, d.store, d.source, d.title,
                d.canonical_product, d.brand, d.category, d.deal_type,
                d.promo_code, d.off_amount, d.off_percent, d.min_qty,
                d.min_spend, d.reward_earned, d.reward_type,
                d.est_shelf_price, d.net_cost_est, 1 if d.is_moneymaker else 0,
                d.fine_print, d.expires_at, d.source_url, d.clip_url,
                1 if d.is_active else 0, payload, d.scraped_at))
        async with aiosqlite.connect(self.path) as db:
            await db.executemany(
                """INSERT OR REPLACE INTO deals VALUES
                   (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                rows)
            await db.execute(
                "INSERT OR REPLACE INTO meta(key,value) VALUES('last_scrape',?)",
                (datetime.now(timezone.utc).isoformat(),))
            await db.commit()
        return len(rows)

    async def expire_deals(self) -> int:
        now = datetime.now(timezone.utc).isoformat()
        async with aiosqlite.connect(self.path) as db:
            cur = await db.execute(
                "UPDATE deals SET is_active=0 WHERE expires_at IS NOT NULL "
                "AND expires_at < ? AND is_active=1", (now,))
            await db.commit()
            return cur.rowcount or 0

    async def query_deals(self, zip_code: Optional[str] = None,
                          store: Optional[str] = None,
                          brand: Optional[str] = None,
                          category: Optional[str] = None,
                          deal_type: Optional[str] = None,
                          exclude_category: Optional[str] = None,
                          source: Optional[str] = None,
                          moneymaker_only: bool = False,
                          max_oop: Optional[float] = None,
                          q: Optional[str] = None,
                          limit: int = 100, offset: int = 0,
                          active_only: bool = True) -> List[CouponDeal]:
        clauses, args = [], []
        if active_only:
            clauses.append("is_active=1")
        if zip_code:
            clauses.append("(zip_code=? OR zip_code='NATIONWIDE')")
            args.append(zip_code)
        if store:
            clauses.append("store=?"); args.append(store)
        if brand:
            clauses.append("brand LIKE ?"); args.append(f"%{brand}%")
        if category:
            clauses.append("category=?"); args.append(category)
        if exclude_category:
            clauses.append("category != ?"); args.append(exclude_category)
        if deal_type:
            clauses.append("deal_type=?"); args.append(deal_type)
        if source:
            clauses.append("source=?"); args.append(source)
        if moneymaker_only:
            clauses.append("is_moneymaker=1")
        if max_oop is not None:
            clauses.append("(net_cost_est IS NOT NULL AND net_cost_est<=?)")
            args.append(max_oop)
        if q:
            clauses.append("(title LIKE ? OR brand LIKE ? OR canonical_product LIKE ?)")
            args += [f"%{q}%"] * 3
        where = (" WHERE " + " AND ".join(clauses)) if clauses else ""
        async with aiosqlite.connect(self.path) as db:
            db.row_factory = aiosqlite.Row
            cur = await db.execute(
                f"SELECT payload FROM deals{where} "
                f"ORDER BY is_moneymaker DESC, reward_earned DESC LIMIT ? OFFSET ?",
                (*args, limit, offset))
            rows = await cur.fetchall()
        return [CouponDeal.model_validate_json(r["payload"]) for r in rows]

    async def counts_by_source(self) -> dict:
        async with aiosqlite.connect(self.path) as db:
            db.row_factory = aiosqlite.Row
            cur = await db.execute(
                "SELECT source, COUNT(*) c FROM deals WHERE is_active=1 "
                "GROUP BY source")
            rows = await cur.fetchall()
            cur = await db.execute("SELECT value FROM meta WHERE key='last_scrape'")
            meta = await cur.fetchone()
        return {"by_source": {r["source"]: r["c"] for r in rows},
                "total_active": sum(r["c"] for r in rows),
                "last_scrape": meta["value"] if meta else None}


class PostgresStorage(SQLiteStorage):
    """Postgres/Supabase backend. Requires asyncpg; not faked — raises if the
    driver is missing. Table layout mirrors SQLite (JSONB payload)."""

    def __init__(self, dsn: str):
        try:
            import asyncpg  # noqa: F401
        except ImportError as e:
            raise RuntimeError(
                "DATABASE_URL points to Postgres but asyncpg is not installed. "
                "Run: pip install asyncpg — or unset DATABASE_URL to use SQLite."
            ) from e
        self.dsn = dsn
        raise RuntimeError(
            "PostgresStorage is stubbed: install asyncpg and implement the "
            "asyncpg pool in backend/storage.py before enabling DATABASE_URL. "
            "SQLite (default) is fully supported.")


def get_storage() -> SQLiteStorage:
    dsn = os.getenv("DATABASE_URL", "").strip()
    if dsn.startswith(("postgres://", "postgresql://")):
        return PostgresStorage(dsn)  # type: ignore[return-value]
    return SQLiteStorage()
