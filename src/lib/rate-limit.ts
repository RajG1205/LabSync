/**
 * Small fixed-window rate limiter.
 *
 * State is per server process (in memory). That is adequate for a single
 * instance and as a defence-in-depth layer, but it is NOT shared across
 * instances/serverless invocations. For multi-instance deployments enforce
 * limits at the edge (CDN/WAF) or back this with a shared store such as Redis.
 */
export type RateLimitResult = { allowed: true } | { allowed: false; retryAfterSeconds: number };

export function createRateLimiter(opts: {
  limit: number;
  windowMs: number;
  now?: () => number;
  maxKeys?: number;
}) {
  const now = opts.now ?? Date.now;
  const maxKeys = opts.maxKeys ?? 10_000;
  const buckets = new Map<string, { count: number; resetAt: number }>();

  function sweep(t: number) {
    for (const [key, b] of buckets) if (b.resetAt <= t) buckets.delete(key);
  }

  return {
    check(key: string): RateLimitResult {
      const t = now();
      let bucket = buckets.get(key);
      if (!bucket || bucket.resetAt <= t) {
        if (buckets.size >= maxKeys) sweep(t);
        // Still full after sweeping: fail closed for unseen keys rather than grow without bound.
        if (buckets.size >= maxKeys) return { allowed: false, retryAfterSeconds: 60 };
        bucket = { count: 0, resetAt: t + opts.windowMs };
        buckets.set(key, bucket);
      }
      if (bucket.count >= opts.limit) {
        return {
          allowed: false,
          retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - t) / 1000)),
        };
      }
      bucket.count += 1;
      return { allowed: true };
    },
    reset() {
      buckets.clear();
    },
  };
}
