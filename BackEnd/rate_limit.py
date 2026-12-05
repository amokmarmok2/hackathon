import time
from collections import defaultdict, deque
from fastapi import HTTPException, Request, status


class RateLimiter:
    """Sliding-window rate limiter + защита от перебора паролей по IP и аккаунту."""

    def __init__(self):
        self.requests: dict[str, deque[float]] = defaultdict(deque)
        self.failed_logins: dict[str, list[float]] = defaultdict(list)

    def check_rate_limit(self, key: str, max_requests: int = 10, window_seconds: int = 60):
        now = time.monotonic()
        q = self.requests[key]
        while q and now - q[0] > window_seconds:
            q.popleft()
        if len(q) >= max_requests:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Слишком много запросов. Повторите попытку через минуту.",
            )
        q.append(now)

    def check_login_lockout(self, identifier: str):
        now = time.monotonic()
        attempts = [t for t in self.failed_logins[identifier] if now - t <= 300]
        self.failed_logins[identifier] = attempts
        if len(attempts) >= 5:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Аккаунт временно заблокирован на 5 минут из-за неверных попыток входа.",
            )

    def record_failed_login(self, identifier: str):
        self.failed_logins[identifier].append(time.monotonic())

    def reset_failed_login(self, identifier: str):
        self.failed_logins.pop(identifier, None)


rate_limiter = RateLimiter()


def client_ip(request: Request) -> str:
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"

