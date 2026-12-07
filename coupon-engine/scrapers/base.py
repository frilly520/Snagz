"""SmartFetcher: shared async HTTP client.

- curl_cffi AsyncSession with Chrome TLS impersonation (falls back to httpx
  if curl_cffi is unavailable).
- Exponential backoff retries on 429/5xx/network errors.
- Simple global rate limiting (min interval between requests).
- feedparser-based RSS helper.
- Playwright network-interception helper (fallback path for JS-heavy pages;
  captures XHR/GraphQL JSON responses). Playwright is optional at runtime:
  if chromium or its system libs are missing, the helper returns {} and the
  caller falls back to plain HTTP.
"""
from __future__ import annotations

import asyncio
import logging
import os
import random
import time
from typing import Any, Dict, List, Optional

import feedparser

log = logging.getLogger("coupon_engine.fetcher")

TIMEOUT = float(os.getenv("SCRAPE_TIMEOUT_SECONDS", "25"))
MAX_RETRIES = int(os.getenv("SCRAPE_MAX_RETRIES", "3"))
MIN_INTERVAL = float(os.getenv("SCRAPE_MIN_INTERVAL_SECONDS", "0.4"))
PROXY = os.getenv("PROXY_URL") or None

DEFAULT_HEADERS = {
    "Accept": "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
    "User-Agent": ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                   "AppleWebKit/537.36 (KHTML, like Gecko) "
                   "Chrome/131.0.0.0 Safari/537.36"),
}


class SmartFetcher:
    def __init__(self, proxy: Optional[str] = None):
        self.proxy = proxy if proxy is not None else PROXY
        self._lock = asyncio.Lock()
        self._last_request = 0.0
        self._session = None
        self._httpx = None

    async def _ensure(self):
        if self._session is None and self._httpx is None:
            try:
                from curl_cffi.requests import AsyncSession
                self._session = AsyncSession(
                    impersonate="chrome", timeout=TIMEOUT,
                    proxies={"http": self.proxy, "https": self.proxy} if self.proxy else None,
                    headers=DEFAULT_HEADERS)
            except Exception as e:  # pragma: no cover
                log.warning("curl_cffi unavailable (%s); using httpx", e)
                import httpx
                self._httpx = httpx.AsyncClient(
                    timeout=TIMEOUT, follow_redirects=True,
                    proxy=self.proxy, headers=DEFAULT_HEADERS)
        return self._session or self._httpx

    async def _throttle(self):
        async with self._lock:
            now = time.monotonic()
            wait = MIN_INTERVAL - (now - self._last_request)
            if wait > 0:
                await asyncio.sleep(wait + random.uniform(0, 0.15))
            self._last_request = time.monotonic()

    async def get(self, url: str, headers: Optional[dict] = None,
                  params: Optional[dict] = None) -> Optional[Any]:
        """GET with retries. Returns a response-like object or None."""
        client = await self._ensure()
        last_err = None
        for attempt in range(MAX_RETRIES):
            await self._throttle()
            try:
                if self._session is not None:
                    resp = await client.get(url, headers=headers, params=params)
                else:
                    resp = await client.get(url, headers=headers, params=params)
                if resp.status_code in (200, 201):
                    return resp
                if resp.status_code in (429, 500, 502, 503, 504):
                    last_err = f"HTTP {resp.status_code}"
                else:
                    log.debug("GET %s -> HTTP %s (no retry)", url, resp.status_code)
                    return resp if resp.status_code < 500 else None
            except Exception as e:
                last_err = str(e)
            await asyncio.sleep(min(2 ** attempt + random.uniform(0, 0.5), 12))
        log.warning("GET %s failed after %d tries: %s", url, MAX_RETRIES, last_err)
        return None

    async def get_text(self, url: str, **kw) -> Optional[str]:
        resp = await self.get(url, **kw)
        if resp is None:
            return None
        try:
            return resp.text
        except Exception:
            return None

    async def get_json(self, url: str, **kw) -> Optional[Any]:
        resp = await self.get(url, **kw)
        if resp is None:
            return None
        try:
            return resp.json()
        except Exception as e:
            log.debug("JSON parse failed for %s: %s", url, e)
            return None

    async def get_feed(self, url: str) -> List[dict]:
        """Fetch and parse an RSS/Atom feed into plain dicts."""
        text = await self.get_text(url)
        if not text:
            return []
        try:
            parsed = feedparser.parse(text)
        except Exception as e:
            log.warning("feed parse failed %s: %s", url, e)
            return []
        out = []
        for entry in parsed.entries or []:
            out.append({
                "title": entry.get("title", ""),
                "link": entry.get("link", ""),
                "summary": entry.get("summary", "") or entry.get("description", ""),
                "published": entry.get("published", ""),
            })
        return out

    async def close(self):
        try:
            if self._session is not None:
                await self._session.close()
            if self._httpx is not None:
                await self._httpx.aclose()
        except Exception:
            pass
        self._session = None
        self._httpx = None


def _playwright_proxy() -> Optional[dict]:
    """Chromium does not reliably inherit this runtime's egress proxy
    from the environment; pass it explicitly (PROXY_URL wins, then the
    standard HTTPS_PROXY). Returns None when no proxy is configured."""
    raw = os.getenv("PROXY_URL") or os.getenv("HTTPS_PROXY") \
        or os.getenv("https_proxy")
    if not raw:
        return None
    try:
        from urllib.parse import urlparse
        u = urlparse(raw)
        if not u.hostname:
            return None
        cfg: Dict[str, Any] = {
            "server": f"{u.scheme}://{u.hostname}:{u.port or 80}"}
        if u.username:
            cfg["username"] = u.username
        if u.password:
            cfg["password"] = u.password
        return cfg
    except Exception:
        return None


async def playwright_capture_json(url: str, url_substrings: List[str],
                                  timeout_ms: int = 30000) -> Dict[str, Any]:
    """Load a page in headless Chromium and capture JSON XHR responses whose
    URL contains any of `url_substrings`. Returns {matched_url: json}.
    Fails soft: returns {} when Playwright/Chromium is unavailable."""
    try:
        from playwright.async_api import async_playwright
    except Exception as e:
        log.warning("playwright not importable: %s", e)
        return {}
    captured: Dict[str, Any] = {}

    async def _run():
        async with async_playwright() as p:
            browser = await p.chromium.launch(
                args=["--no-sandbox", "--disable-dev-shm-usage"],
                proxy=_playwright_proxy())
            page = await browser.new_page()

            async def on_response(resp):
                try:
                    if any(s in resp.url for s in url_substrings):
                        ct = resp.headers.get("content-type", "")
                        if "json" in ct:
                            captured[resp.url] = await resp.json()
                except Exception:
                    pass

            page.on("response", lambda r: asyncio.create_task(on_response(r)))
            try:
                await page.goto(url, timeout=timeout_ms,
                                wait_until="networkidle")
            except Exception:
                pass
            await page.wait_for_timeout(1500)
            await browser.close()

    try:
        await asyncio.wait_for(_run(), timeout=timeout_ms / 1000 + 20)
    except Exception as e:
        log.warning("playwright capture failed for %s: %s", url, e)
        return {}
    return captured
