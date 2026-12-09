interface Bucket {
  timestamps: number[];
}

export class SlidingWindowRateLimiter {
  private readonly buckets = new Map<string, Bucket>();
  private readonly maxRequests: number;
  private readonly windowMs: number;

  constructor(maxRequests = 12, windowMs = 10 * 60 * 1000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  check(
    key: string,
    nowMs: number = Date.now(),
    recordAttempt = true
  ): {
    allowed: boolean;
    retryAfterSeconds: number;
    remaining: number;
  } {
    const cutoff = nowMs - this.windowMs;
    const bucket = this.buckets.get(key) ?? { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);

    if (bucket.timestamps.length >= this.maxRequests) {
      const oldest = bucket.timestamps[0] ?? nowMs;
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((oldest + this.windowMs - nowMs) / 1000)
      );
      this.buckets.set(key, bucket);
      return { allowed: false, retryAfterSeconds, remaining: 0 };
    }

    if (recordAttempt) {
      bucket.timestamps.push(nowMs);
    }
    this.buckets.set(key, bucket);

    if (this.buckets.size > 4000) {
      for (const [entryKey, entryBucket] of this.buckets.entries()) {
        if (
          entryBucket.timestamps.length === 0 ||
          entryBucket.timestamps[entryBucket.timestamps.length - 1] <= cutoff
        ) {
          this.buckets.delete(entryKey);
        }
      }
    }

    return {
      allowed: true,
      retryAfterSeconds: 0,
      remaining: Math.max(0, this.maxRequests - bucket.timestamps.length),
    };
  }

  reset(key: string): void {
    this.buckets.delete(key);
  }
}

export function getClientIpFromHeaders(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim() || "unknown";
  }
  const realIp = headers.get("x-real-ip") || headers.get("x-ms-client-principal-ip");
  return realIp?.trim() || "unknown";
}
