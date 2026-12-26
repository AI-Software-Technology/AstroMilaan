/**
 * Lightweight sliding-window rate limiter for authentication, OTP, and registration endpoints.
 * Keeps keys scoped by action namespace + client IP or identifier.
 */

interface BucketEntry {
  timestamps: number[];
}

export class SlidingWindowRateLimiter {
  private buckets = new Map<string, BucketEntry>();

  checkAndConsume(
    key: string,
    maxRequests: number,
    windowMs: number,
    nowMs = Date.now()
  ): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
    const cutoff = nowMs - windowMs;
    const entry = this.buckets.get(key) || { timestamps: [] };
    const recent = entry.timestamps.filter((t) => t > cutoff);

    if (recent.length >= maxRequests) {
      const oldest = recent[0] ?? nowMs;
      const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000));
      entry.timestamps = recent;
      this.buckets.set(key, entry);
      return { allowed: false, remaining: 0, retryAfterSeconds };
    }

    recent.push(nowMs);
    entry.timestamps = recent;
    this.buckets.set(key, entry);
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - recent.length),
      retryAfterSeconds: 0,
    };
  }

  resetKey(key: string): void {
    this.buckets.delete(key);
  }

  resetAll(): void {
    this.buckets.clear();
  }
}

export const authRateLimiter = new SlidingWindowRateLimiter();
