import type { NextFunction, Request, Response } from "express";

type Bucket = {
  count: number;
  resetAt: number;
};

type RateLimitOptions = {
  name: string;
  windowMs: number;
  max: number;
  keyGenerator?: (req: Request) => string;
};

export const createRateLimiter = (options: RateLimitOptions) => {
  const buckets = new Map<string, Bucket>();

  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of buckets.entries()) {
      if (bucket.resetAt <= now) {
        buckets.delete(key);
      }
    }
  }, Math.max(options.windowMs, 60_000));
  cleanup.unref();

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const rawKey = options.keyGenerator ? options.keyGenerator(req) : req.ip || "unknown";
    const bucketKey = `${options.name}:${rawKey}`;
    const existing = buckets.get(bucketKey);

    if (!existing || existing.resetAt <= now) {
      const nextBucket: Bucket = { count: 1, resetAt: now + options.windowMs };
      buckets.set(bucketKey, nextBucket);
      res.setHeader("X-RateLimit-Limit", String(options.max));
      res.setHeader("X-RateLimit-Remaining", String(Math.max(0, options.max - 1)));
      return next();
    }

    existing.count += 1;
    const remaining = Math.max(0, options.max - existing.count);
    res.setHeader("X-RateLimit-Limit", String(options.max));
    res.setHeader("X-RateLimit-Remaining", String(remaining));

    if (existing.count > options.max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSeconds));
      return res.status(429).json({
        error: "Too many requests. Please try again later.",
        retry_after_seconds: retryAfterSeconds,
      });
    }

    return next();
  };
};
