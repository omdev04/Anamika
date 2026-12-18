import { unstable_cache } from "next/cache";

interface CachedQueryOptions {
  revalidate: number;
  tags?: string[];
}

/**
 * Wraps Next.js unstable_cache with a safe fallback when executed outside the
 * Next.js server runtime (for example in Vitest unit tests or CLI scripts).
 */
export async function cachedQuery<T>(
  keyParts: string[],
  fn: () => Promise<T>,
  options: CachedQueryOptions
): Promise<T> {
  if (process.env.VITEST || process.env.NODE_ENV === "test") {
    return fn();
  }

  try {
    const cachedFn = unstable_cache(fn, keyParts, {
      revalidate: options.revalidate,
      tags: options.tags,
    });
    return await cachedFn();
  } catch (err) {
    // Only fall back when Next.js incrementalCache context is unavailable.
    const message = err instanceof Error ? err.message : "";
    if (message.includes("incrementalCache") || message.includes("staticGenerationAsyncStorage")) {
      return fn();
    }
    throw err;
  }
}
