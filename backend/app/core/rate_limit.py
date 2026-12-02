"""Sliding-window rate limits kept in process memory.

The API runs as a single process (WebSockets are tracked in memory as well), so an in-memory
counter is enough; several workers would need a shared store such as Redis instead.
"""

import math
import time
from collections import deque

from app.common.exceptions import TooManyRequestsError
from app.core.config import settings

# Forget idle keys once this many are tracked, so the table cannot grow without bound.
MAX_TRACKED_KEYS = 10_000


class RateLimiter:
    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = {}

    def check(self, key: str, limit: int, window_seconds: float) -> None:
        """Counts one attempt for `key`; raises once more than `limit` fall within the window."""
        if not settings.rate_limit_enabled:
            return
        now = time.monotonic()
        hits = self._hits.setdefault(key, deque())
        while hits and hits[0] <= now - window_seconds:
            hits.popleft()
        if len(hits) >= limit:
            retry_after = max(1, math.ceil(hits[0] + window_seconds - now))
            raise TooManyRequestsError(f"Too many attempts. Try again in {retry_after} seconds.")
        hits.append(now)
        if len(self._hits) > MAX_TRACKED_KEYS:
            self._forget_idle(now, window_seconds)

    def _forget_idle(self, now: float, window_seconds: float) -> None:
        for key in [
            k for k, hits in self._hits.items() if not hits or hits[-1] <= now - window_seconds
        ]:
            del self._hits[key]

    def reset(self) -> None:
        self._hits.clear()


limiter = RateLimiter()
