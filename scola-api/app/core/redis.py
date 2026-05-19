"""
Redis client with an in-memory fallback.

If the configured Redis server is unreachable, we transparently fall back to
an in-process dict supporting the same `get` / `setex` / `set` / `delete` /
`close` methods we use. This keeps local dev working without a Redis install.
Tokens still expire (we honour TTLs); they just don't survive a process restart.
"""

import asyncio
import socket
import time
from typing import Any
from urllib.parse import urlparse

import redis.asyncio as aioredis

from app.core.config import settings


class InMemoryRedis:
    def __init__(self) -> None:
        self._store: dict[str, tuple[str, float | None]] = {}
        self._lock = asyncio.Lock()

    def _expired(self, expires_at: float | None) -> bool:
        return expires_at is not None and expires_at < time.time()

    async def get(self, key: str) -> str | None:
        async with self._lock:
            val = self._store.get(key)
            if not val:
                return None
            data, exp = val
            if self._expired(exp):
                self._store.pop(key, None)
                return None
            return data

    async def setex(self, key: str, ttl_seconds: int, value: str) -> None:
        async with self._lock:
            self._store[key] = (value, time.time() + ttl_seconds)

    async def set(self, key: str, value: str) -> None:
        async with self._lock:
            self._store[key] = (value, None)

    async def delete(self, *keys: str) -> int:
        async with self._lock:
            removed = 0
            for k in keys:
                if self._store.pop(k, None) is not None:
                    removed += 1
            return removed

    async def close(self) -> None:
        self._store.clear()

    async def ping(self) -> bool:
        return True


def _redis_reachable(url: str, timeout: float = 0.3) -> bool:
    try:
        parsed = urlparse(url)
        host = parsed.hostname or "localhost"
        port = parsed.port or 6379
        with socket.create_connection((host, port), timeout=timeout):
            return True
    except OSError:
        return False


if _redis_reachable(settings.REDIS_URL):
    redis_client: Any = aioredis.from_url(
        settings.REDIS_URL, encoding="utf-8", decode_responses=True
    )
    print(f"[redis] connected to {settings.REDIS_URL}")
else:
    redis_client = InMemoryRedis()
    print(f"[redis] {settings.REDIS_URL} not reachable — using in-memory fallback")


async def get_redis() -> Any:
    return redis_client
