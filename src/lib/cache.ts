import { revalidateTag, unstable_cache } from "next/cache";

interface CachedQueryOptions {
  revalidate: number;
  tags?: string[];
}

interface L1Entry {
  value: unknown;
  expiresAt: number;
  tags: string[];
}

const MAX_L1_ENTRIES = 500;

const globalForCache = globalThis as unknown as {
  __anamikaL1Cache?: Map<string, L1Entry>;
  __anamikaInflight?: Map<string, Promise<unknown>>;
};

const l1Cache = globalForCache.__anamikaL1Cache ?? new Map<string, L1Entry>();
const inflight = globalForCache.__anamikaInflight ?? new Map<string, Promise<unknown>>();
globalForCache.__anamikaL1Cache = l1Cache;
globalForCache.__anamikaInflight = inflight;

function setL1(cacheKey: string, value: unknown, ttlSeconds: number, tags: string[]) {
  if (l1Cache.size >= MAX_L1_ENTRIES) {
    const oldestKey = l1Cache.keys().next().value;
    if (oldestKey !== undefined) {
      l1Cache.delete(oldestKey);
    }
  }
  l1Cache.set(cacheKey, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
    tags,
  });
}

/**
 * Two-tier cache for high-latency remote databases (e.g. TiDB Cloud across regions):
 * - L1: In-memory TTL cache + in-flight request deduplication (0ms on warm hits)
 * - L2: Next.js unstable_cache (shared across serverless instances when available)
 */
export async function cachedQuery<T>(
  keyParts: string[],
  fn: () => Promise<T>,
  options: CachedQueryOptions
): Promise<T> {
  if (process.env.VITEST || process.env.NODE_ENV === "test") {
    return fn();
  }

  const tags = options.tags ?? [];
  const cacheKey = keyParts.join("::");
  const now = Date.now();

  const hit = l1Cache.get(cacheKey);
  if (hit && hit.expiresAt > now) {
    return hit.value as T;
  }

  const existing = inflight.get(cacheKey);
  if (existing) {
    return existing as Promise<T>;
  }

  const promise = (async () => {
    let result: T;
    try {
      const cachedFn = unstable_cache(fn, keyParts, {
        revalidate: options.revalidate,
        tags,
      });
      result = await cachedFn();
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      if (message.includes("incrementalCache") || message.includes("staticGenerationAsyncStorage")) {
        result = await fn();
      } else {
        throw err;
      }
    }
    setL1(cacheKey, result, options.revalidate, tags);
    return result;
  })();

  inflight.set(cacheKey, promise);
  try {
    return await promise;
  } finally {
    inflight.delete(cacheKey);
  }
}

/**
 * Invalidates both L1 in-memory cache and Next.js L2 cache tags immediately
 * after admin mutations.
 */
export function invalidateCacheTags(tags: string[]): void {
  if (tags.length === 0) return;

  const tagSet = new Set(tags);
  for (const [key, entry] of l1Cache.entries()) {
    if (entry.tags.some((t) => tagSet.has(t))) {
      l1Cache.delete(key);
    }
  }

  if (process.env.VITEST || process.env.NODE_ENV === "test") {
    return;
  }

  for (const tag of tagSet) {
    try {
      revalidateTag(tag);
    } catch {
      // Safe no-op outside Next.js request context
    }
  }
}
