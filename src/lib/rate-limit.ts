interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const globalForRateLimit = globalThis as unknown as {
  __anamikaRateLimitStore?: Map<string, RateLimitEntry>;
};

const MAX_STORE_ENTRIES_BEFORE_PRUNE = 1000;

function getStore(): Map<string, RateLimitEntry> {
  if (!globalForRateLimit.__anamikaRateLimitStore) {
    globalForRateLimit.__anamikaRateLimitStore = new Map<string, RateLimitEntry>();
  }
  return globalForRateLimit.__anamikaRateLimitStore;
}

function pruneExpired(store: Map<string, RateLimitEntry>, now: number): void {
  for (const [entryKey, entry] of store.entries()) {
    if (now >= entry.resetAt) {
      store.delete(entryKey);
    }
  }
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

/**
 * Single-process in-memory fixed-window rate limiter (no Redis or background timers).
 */
export function checkRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const safeWindowMs = Math.max(1, windowMs);
  const store = getStore();

  if (store.size > MAX_STORE_ENTRIES_BEFORE_PRUNE) {
    pruneExpired(store, now);
  }

  if (limit <= 0) {
    return { allowed: false, remaining: 0, resetAt: now + safeWindowMs };
  }

  const existing = store.get(key);
  if (!existing || now >= existing.resetAt) {
    const resetAt = now + safeWindowMs;
    store.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      resetAt,
    };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: existing.resetAt,
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
  };
}

/**
 * Clears all rate-limit buckets (intended for automated tests).
 */
export function resetRateLimitStore(): void {
  getStore().clear();
}
