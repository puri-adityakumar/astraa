import { createHmac, randomBytes } from "node:crypto";

/**
 * Best-effort client identity for rate limiting. On Vercel the platform
 * sets `x-forwarded-for` to the real client IP, so the first hop is the
 * client; `x-real-ip` and a shared "anonymous" bucket cover other setups.
 */
export function clientIdentifier(request: Request): string {
  const firstHop = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (firstHop) {
    return firstHop;
  }
  return request.headers.get("x-real-ip")?.trim() || "anonymous";
}

interface MemoryBucket {
  count: number;
  resetAt: number;
}

/**
 * Per-instance fixed-window limiter. Each key gets its own window
 * anchored at its first request. Bounded to `maxBuckets` live keys so a
 * flood of spoofed IPs cannot grow memory: expired buckets are swept first,
 * then the oldest bucket is evicted.
 */
export class MemoryFixedWindow {
  private readonly buckets = new Map<string, MemoryBucket>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly maxBuckets: number,
  ) {}

  get size(): number {
    return this.buckets.size;
  }

  check(key: string, now: number = Date.now()): boolean {
    const bucket = this.buckets.get(key);
    if (bucket && bucket.resetAt > now) {
      if (bucket.count >= this.limit) {
        return false;
      }
      bucket.count += 1;
      return true;
    }
    if (bucket) {
      this.buckets.delete(key);
    }
    this.ensureCapacity(now);
    this.buckets.set(key, { count: 1, resetAt: now + this.windowMs });
    return true;
  }

  private ensureCapacity(now: number): void {
    if (this.buckets.size < this.maxBuckets) {
      return;
    }
    for (const [key, bucket] of this.buckets) {
      if (bucket.resetAt <= now) {
        this.buckets.delete(key);
      }
    }
    if (this.buckets.size >= this.maxBuckets) {
      const oldest = this.buckets.keys().next();
      if (!oldest.done) {
        this.buckets.delete(oldest.value);
      }
    }
  }
}

const MEMORY_MAX_BUCKETS = 10_000;

export function localRequestLimit(limit: number): (request: Request) => boolean {
  const window = new MemoryFixedWindow(limit, 60_000, MEMORY_MAX_BUCKETS);
  const salt = randomBytes(32);
  return (request) => {
    const bucket = createHmac("sha256", salt).update(clientIdentifier(request)).digest("hex");
    return window.check(bucket);
  };
}
