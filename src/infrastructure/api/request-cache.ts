const CACHE_TTL_MS = 1000 * 60 * 5

interface CacheEntry {
  data: unknown
  expiresAt: number
}

const memoryCache = new Map<string, CacheEntry>()

function getValidCacheEntry(cacheKey: string) {
  const cachedEntry = memoryCache.get(cacheKey)

  if (!cachedEntry) {
    return null
  }

  if (cachedEntry.expiresAt <= Date.now()) {
    memoryCache.delete(cacheKey)
    return null
  }

  return cachedEntry
}

export function getCachedResponse<T>(cacheKey: string): T | null {
  const cachedEntry = getValidCacheEntry(cacheKey)

  if (!cachedEntry) {
    return null
  }

  return cachedEntry.data as T
}

export function setCachedResponse<T>(cacheKey: string, data: T) {
  memoryCache.set(cacheKey, {
    data,
    expiresAt: Date.now() + CACHE_TTL_MS,
  })
}

export function clearExpiredResponses() {
  for (const [cacheKey, cachedEntry] of memoryCache.entries()) {
    if (cachedEntry.expiresAt <= Date.now()) {
      memoryCache.delete(cacheKey)
    }
  }
}
