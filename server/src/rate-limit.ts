export interface RateLimitOptions {
  /** Requests allowed per key in one window. */
  limit: number;
  /** Window length in milliseconds. */
  windowMs: number;
  /** Upper bound on tracked keys; least recently used keys are dropped first. */
  maxEntries?: number;
}

export interface RateLimitDecision {
  allowed: boolean;
  /** Whole seconds until the window resets. */
  retryAfterSeconds: number;
}

export interface RateLimiter {
  /** Count one request for `key`. */
  take(key: string, now?: number): RateLimitDecision;
}

/**
 * Fixed-window counter per key. Bounded to `maxEntries` buckets.
 *
 * A table that is full evicts idle keys, so spoofed key churn can reset a
 * bucket. Keep `maxEntries` well above the real client count.
 */
export function createRateLimiter(options: RateLimitOptions): RateLimiter {
  const { limit, windowMs, maxEntries = 10_000 } = options;
  if (!Number.isInteger(limit) || limit < 1) {
    throw new Error("Rate limit must be a positive integer.");
  }
  if (!Number.isFinite(windowMs) || windowMs < 1) {
    throw new Error("Rate limit window must be a positive number of milliseconds.");
  }
  if (!Number.isInteger(maxEntries) || maxEntries < 1) {
    throw new Error("Rate limit entry cap must be a positive integer.");
  }

  const buckets = new Map<string, { count: number; resetAt: number }>();

  function evictIdle(now: number): void {
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(key);
    }
    while (buckets.size >= maxEntries) {
      const oldest = buckets.keys().next().value;
      if (oldest === undefined) break;
      buckets.delete(oldest);
    }
  }

  return {
    take(key, now = Date.now()) {
      let bucket = buckets.get(key);
      if (bucket && bucket.resetAt <= now) {
        buckets.delete(key);
        bucket = undefined;
      }

      if (!bucket) {
        if (buckets.size >= maxEntries) evictIdle(now);
        bucket = { count: 0, resetAt: now + windowMs };
        buckets.set(key, bucket);
      } else {
        // Keep active keys at the end so churn evicts idle keys first.
        buckets.delete(key);
        buckets.set(key, bucket);
      }

      bucket.count += 1;
      return {
        allowed: bucket.count <= limit,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((bucket.resetAt - now) / 1000),
        ),
      };
    },
  };
}
