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

  check(key: string, nowMs: number = Date.now()): {
    allowed: boolean;
    retryAfterSeconds: number;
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
      return { allowed: false, retryAfterSeconds };
    }

    bucket.timestamps.push(nowMs);
    this.buckets.set(key, bucket);

    // Opportunistic cleanup so memory stays bounded.
    if (this.buckets.size > 2000) {
      for (const [entryKey, entryBucket] of this.buckets.entries()) {
        if (
          entryBucket.timestamps.length === 0 ||
          entryBucket.timestamps[entryBucket.timestamps.length - 1] <= cutoff
        ) {
          this.buckets.delete(entryKey);
        }
      }
    }

    return { allowed: true, retryAfterSeconds: 0 };
  }
}
