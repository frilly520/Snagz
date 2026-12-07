"""Signed webhook dispatcher: pushes deals/stacks/rolling_plans to the
user's web app after each scrape cycle.

- URL from WEBAPP_WEBHOOK_URL; when unset, dispatch is a logged no-op.
- Signature: HMAC-SHA256 of the raw body with BACKEND_API_KEY, sent as
  X-Webhook-Signature; the API key itself is sent as X-API-Key.
"""
from __future__ import annotations

import hashlib
import hmac
import json
import logging
import os
from typing import List

import httpx

from schema import CouponDeal, RollingTransactionPlan, StackedScenario

log = logging.getLogger("coupon_engine.webhook")


async def dispatch(deals: List[CouponDeal], stacks: List[StackedScenario],
                   plans: List[RollingTransactionPlan],
                   event: str = "scrape.completed") -> bool:
    url = os.getenv("WEBAPP_WEBHOOK_URL", "").strip()
    if not url:
        log.info("webhook: WEBAPP_WEBHOOK_URL unset — skipping dispatch "
                 "(%d deals, %d stacks, %d plans computed locally)",
                 len(deals), len(stacks), len(plans))
        return False
    api_key = os.getenv("BACKEND_API_KEY", "")
    body = json.dumps({
        "event": event,
        "deals": [d.model_dump() for d in deals],
        "stacks": [s.model_dump() for s in stacks],
        "rolling_plans": [p.model_dump() for p in plans],
    }).encode("utf-8")
    sig = hmac.new(api_key.encode("utf-8"), body, hashlib.sha256).hexdigest()
    headers = {"Content-Type": "application/json",
               "X-API-Key": api_key, "X-Webhook-Signature": sig}
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(url, content=body, headers=headers)
        log.info("webhook: POST %s -> HTTP %s", url, resp.status_code)
        return resp.status_code < 300
    except Exception as e:
        log.warning("webhook dispatch failed: %s", e)
        return False
