const MAX_FAILED_ATTEMPTS = 5;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;

type LoginAttempt = {
  count: number;
  windowStartedAt: number;
};

const attempts = new Map<string, LoginAttempt>();

export function getLoginRateLimit(identifier: string, now = Date.now()) {
  const attempt = attempts.get(identifier);

  if (!attempt) {
    return { blocked: false, retryAfterSeconds: 0 };
  }

  const resetAt = attempt.windowStartedAt + ATTEMPT_WINDOW_MS;

  if (now >= resetAt) {
    attempts.delete(identifier);
    return { blocked: false, retryAfterSeconds: 0 };
  }

  const blocked = attempt.count >= MAX_FAILED_ATTEMPTS;

  return {
    blocked,
    retryAfterSeconds: blocked ? Math.max(1, Math.ceil((resetAt - now) / 1000)) : 0,
  };
}

export function recordFailedLogin(identifier: string, now = Date.now()) {
  const current = attempts.get(identifier);
  const isExpired =
    !current || now >= current.windowStartedAt + ATTEMPT_WINDOW_MS;
  const next = isExpired
    ? { count: 1, windowStartedAt: now }
    : { ...current, count: current.count + 1 };

  attempts.set(identifier, next);

  return getLoginRateLimit(identifier, now);
}

export function clearFailedLogins(identifier: string) {
  attempts.delete(identifier);
}

export function resetLoginRateLimits() {
  attempts.clear();
}
