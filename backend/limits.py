"""Simple in-memory usage limits that protect the Gemini bill on a public site.

Counts reset when the server restarts, and only work for a single server.
Several servers would need a shared store such as Redis.
"""
import time
from collections import deque


class UsageLimit:
    def __init__(self, per_visitor_hour: int = 5, total_per_day: int = 100):
        self.per_visitor_hour = per_visitor_hour
        self.total_per_day = total_per_day
        self._calls: deque[tuple[float, str]] = deque()

    def allow(self, visitor: str, now: float | None = None) -> bool:
        now = time.time() if now is None else now
        while self._calls and self._calls[0][0] <= now - 86400:
            self._calls.popleft()
        recent = sum(1 for at, who in self._calls if who == visitor and at > now - 3600)
        if len(self._calls) >= self.total_per_day or recent >= self.per_visitor_hour:
            return False
        self._calls.append((now, visitor))
        return True
