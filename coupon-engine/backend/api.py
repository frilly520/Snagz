"""Coupon Engine FastAPI service.

Auth: every /api/v1/* route requires header  X-API-Key: $BACKEND_API_KEY
(/health is open). CORS is wide open for the user's own web app; tighten
allow_origins in production.

Run:  uvicorn backend.api:app --host 0.0.0.0 --port 8791
"""
from __future__ import annotations

import asyncio
import os
import sys
import uuid
from pathlib import Path
from typing import Dict, List, Optional

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from backend.storage import get_storage
from parsers.normalizer import dedupe_deals, enrich_deal
from parsers.stacker import build_rolling_plans, build_stacks
from run_pipeline import run_scrape

API_KEY = os.getenv("BACKEND_API_KEY", "")

app = FastAPI(title="Coupon Engine", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"],
                   allow_headers=["*"])

storage = get_storage()
JOBS: Dict[str, dict] = {}


async def require_key(x_api_key: Optional[str] = Header(default=None)):
    if not API_KEY:
        raise HTTPException(500, "BACKEND_API_KEY is not configured on the server")
    if x_api_key != API_KEY:
        raise HTTPException(401, "invalid or missing X-API-Key")
    return True


@app.on_event("startup")
async def _startup():
    await storage.init()


@app.get("/health")
async def health():
    counts = await storage.counts_by_source()
    return {"status": "ok", "active_deals": counts["total_active"],
            "deals_by_source": counts["by_source"],
            "last_scrape": counts["last_scrape"]}


@app.get("/api/v1/deals", dependencies=[Depends(require_key)])
async def deals(zip_code: Optional[str] = None, store: Optional[str] = None,
                brand: Optional[str] = None, category: Optional[str] = None,
                deal_type: Optional[str] = None,
                exclude_category: Optional[str] = None,
                source: Optional[str] = None,
                moneymaker_only: bool = False,
                max_oop: Optional[float] = None, q: Optional[str] = None,
                limit: int = Query(100, le=500), offset: int = 0):
    rows = await storage.query_deals(
        zip_code=zip_code, store=store, brand=brand, category=category,
        deal_type=deal_type, exclude_category=exclude_category, source=source,
        moneymaker_only=moneymaker_only, max_oop=max_oop, q=q,
        limit=limit, offset=offset)
    return {"count": len(rows), "deals": [d.model_dump() for d in rows]}


@app.get("/api/v1/promo-codes", dependencies=[Depends(require_key)])
async def promo_codes(merchant: Optional[str] = None,
                      limit: int = Query(100, le=500), offset: int = 0):
    rows = await storage.query_deals(deal_type="promo_code",
                                     q=merchant, limit=limit, offset=offset)
    return {"count": len(rows),
            "promo_codes": [d.model_dump() for d in rows]}


async def _load_deals(zip_code: Optional[str], store: Optional[str]):
    rows = await storage.query_deals(zip_code=zip_code, store=store,
                                     limit=500, offset=0)
    return dedupe_deals([enrich_deal(d) for d in rows])


def _filter_prefs(items, preferred_brands, exclude_categories):
    out = []
    for it in items:
        if exclude_categories and it.category in exclude_categories:
            continue
        out.append(it)
    if preferred_brands:
        pref = [i for i in out if i.brand in preferred_brands]
        rest = [i for i in out if i.brand not in preferred_brands]
        out = pref + rest
    return out


@app.get("/api/v1/stacks", dependencies=[Depends(require_key)])
async def stacks(zip_code: str = "50023", store: Optional[str] = None,
                 max_oop: Optional[float] = None,
                 preferred_brands: Optional[str] = None,
                 exclude_categories: Optional[str] = None,
                 limit: int = Query(50, le=200)):
    deals = await _load_deals(zip_code, store)
    result = build_stacks(deals, zip_code=zip_code)
    if max_oop is not None:
        result = [s for s in result if s.out_of_pocket <= max_oop]
    result = _filter_prefs(
        result,
        [b.strip() for b in preferred_brands.split(",")] if preferred_brands else None,
        [c.strip() for c in exclude_categories.split(",")] if exclude_categories else None)
    return {"count": len(result[:limit]),
            "stacks": [s.model_dump() for s in result[:limit]]}


@app.get("/api/v1/rolling-plans", dependencies=[Depends(require_key)])
async def rolling_plans(store: Optional[str] = None,
                        max_budget_oop: float = 50.0,
                        preferred_brands: Optional[str] = None,
                        exclude_categories: Optional[str] = None,
                        zip_code: str = "50023",
                        limit: int = Query(50, le=200)):
    deals = await _load_deals(zip_code, store)
    result = build_rolling_plans(deals, zip_code=zip_code,
                                 max_budget_oop=max_budget_oop)
    if store:
        result = [p for p in result if p.store == store]
    result = _filter_prefs(
        result, None,
        [c.strip() for c in exclude_categories.split(",")] if exclude_categories else None)
    if preferred_brands:
        brands = [b.strip() for b in preferred_brands.split(",")]
        result.sort(key=lambda p: 0 if any(
            b in " ".join(s.description for s in p.steps) for b in brands) else 1)
    return {"count": len(result[:limit]),
            "rolling_plans": [p.model_dump() for p in result[:limit]]}


class ScrapeJobRequest(BaseModel):
    zip_code: str = "50023"
    sources: Optional[List[str]] = None


@app.post("/api/v1/jobs/scrape", dependencies=[Depends(require_key)])
async def start_scrape(req: ScrapeJobRequest):
    job_id = uuid.uuid4().hex[:16]
    JOBS[job_id] = {"job_id": job_id, "status": "running",
                    "zip_code": req.zip_code, "per_source": {}, "errors": {}}

    async def _run():
        try:
            summary = await run_scrape(req.zip_code, sources=req.sources)
            JOBS[job_id].update({
                "status": "completed", "per_source": summary["per_source"],
                "errors": summary["errors"],
                "total_deals": summary["total_deals"],
                "stacks": len(summary["stacks"]),
                "rolling_plans": len(summary["plans"])})
        except Exception as e:
            JOBS[job_id].update({"status": "failed", "error": str(e)})

    asyncio.create_task(_run())
    return {"job_id": job_id, "status": "running"}


@app.get("/api/v1/jobs/{job_id}", dependencies=[Depends(require_key)])
async def job_status(job_id: str):
    job = JOBS.get(job_id)
    if not job:
        raise HTTPException(404, "job not found")
    return job
