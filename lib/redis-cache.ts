import { Redis } from 'ioredis';
import crypto from 'crypto';

/**
 * Namespace global untuk seluruh cache Redis landing.
 * Setiap key diberi prefix versi dari `cache:global:version`. Webhook
 * /api/revalidate memanggil bumpCacheVersion(GLOBAL_CACHE_PREFIX) sehingga
 * semua key lama otomatis tidak terbaca lagi (tanpa perlu menghapus satu per satu).
 */
export const GLOBAL_CACHE_PREFIX = 'cache:global';

const redis = new Redis(process.env.REDIS_URL || 'redis://127.0.0.1:6379', {
  password: process.env.REDIS_PASSWORD || undefined,
  maxRetriesPerRequest: 1,
  retryStrategy(times) {
    if (times > 2) return null;
    return Math.min(times * 50, 2000);
  },
});

let isRedisUnavailable = false;
let redisRetryTimer: ReturnType<typeof setTimeout> | null = null;
let lastRedisErrorLogged = 0;

redis.on('error', (err: Error) => {
  isRedisUnavailable = true;

  // Circuit breaker: coba lagi setelah 30 detik
  if (!redisRetryTimer) {
    redisRetryTimer = setTimeout(() => {
      isRedisUnavailable = false;
      redisRetryTimer = null;
    }, 30000);
  }

  const now = Date.now();
  if (now - lastRedisErrorLogged > 60000) {
    console.warn(`[Redis] ${err.message}`);
    lastRedisErrorLogged = now;
  }
});

export interface CacheOptions {
  ttlSeconds?: number;
  skipCacheWrite?: boolean;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * 1. Cache Key Normalization
 * Deterministic builder: parameter yang sama selalu menghasilkan key yang sama.
 */
export function buildCacheKey(
  prefix: string,
  version: string,
  params: Record<string, string | undefined>
): string {
  const sortedKeys = Object.keys(params).sort();

  const queryParts = sortedKeys
    .map((k) => {
      const val = params[k];
      if (!val) return null;
      const normalizedVal = val.toString().trim().toLowerCase().replace(/[^a-z0-9-]/g, '-');
      return `${k}:${normalizedVal}`;
    })
    .filter((part): part is string => part !== null);

  const queryHash =
    queryParts.length > 0
      ? crypto.createHash('md5').update(queryParts.join('|')).digest('hex').substring(0, 8)
      : 'all';

  return `${prefix}:${version}:${queryHash}`;
}

/**
 * 2. Cache getter dengan stampede protection (mutex lock).
 * Fetcher dijalankan tepat sekali per miss. Error dari fetcher diteruskan
 * ke pemanggil (bukan dijalankan ulang seperti sebelumnya).
 */
export async function getCachedData<T>(
  key: string,
  fetcher: () => Promise<T>,
  options: CacheOptions = {}
): Promise<T> {
  const ttl = options.ttlSeconds ?? 3600;

  // Circuit breaker: lewati Redis bila sedang diketahui down
  if (isRedisUnavailable) {
    return fetcher();
  }

  let scopedKey: string;
  let lockKey: string;
  try {
    const namespace = await getCacheVersion(GLOBAL_CACHE_PREFIX);
    scopedKey = `${GLOBAL_CACHE_PREFIX}:${namespace}:${key}`;
    lockKey = `lock:${scopedKey}`;

    const cached = await redis.get(scopedKey);
    if (cached) return JSON.parse(cached) as T;
  } catch (error) {
    console.error(`[Redis] Read failover for key ${key}`, error);
    return fetcher();
  }

  // CACHE MISS: ambil lock 5 detik supaya hanya satu request yang memanggil backend
  let lockAcquired = false;
  try {
    lockAcquired = (await redis.set(lockKey, 'locked', 'PX', 5000, 'NX')) === 'OK';
  } catch {
    lockAcquired = false;
  }

  if (!lockAcquired) {
    await sleep(300);
    try {
      const retryCached = await redis.get(scopedKey);
      if (retryCached) return JSON.parse(retryCached) as T;
    } catch {
      // lanjut ke fetch langsung
    }
  }

  try {
    const data = await fetcher();

    if (!options.skipCacheWrite && data) {
      try {
        await redis.setex(scopedKey, ttl, JSON.stringify(data));
      } catch (error) {
        console.error(`[Redis] Failed to write key ${key}`, error);
      }
    }

    return data;
  } finally {
    if (lockAcquired) {
      await redis.del(lockKey).catch(() => undefined);
    }
  }
}

/**
 * 3. Version rotation untuk invalidasi.
 */
export async function getCacheVersion(prefix: string): Promise<string> {
  if (isRedisUnavailable) {
    return 'v1';
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const version = await Promise.race([
      redis.get(`${prefix}:version`),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('redis timeout')), 2000);
      }),
    ]);
    return version || 'v1';
  } catch {
    return 'v1';
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function bumpCacheVersion(prefix: string): Promise<void> {
  try {
    await redis.incr(`${prefix}:version`);
  } catch (error) {
    console.error('[Redis] Failed to bump version', error);
  }
}
