export type PublicSupabaseConfig = {
  url: string;
  key: string;
};

type CacheEntry = {
  data: unknown;
  expiresAt: number;
};

const responseCache = new Map<string, CacheEntry>();
const inFlightRequests = new Map<string, Promise<unknown>>();
const requestTimeoutMs = 10_000;
const staleGraceMs = 5 * 60_000;

function isTransientError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const status = (error as Error & { status?: number }).status;
  if (status !== undefined) {
    return [408, 429, 500, 502, 503, 504].includes(status);
  }
  return error.name === "TimeoutError" || error.name === "TypeError";
}

async function requestSupabase<T>(url: string, key: string): Promise<T> {
  // Retry only transient failures; permission/schema errors need attention.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(requestTimeoutMs),
      });
      if (!response.ok) {
        const error = new Error(`Supabase REST HTTP ${response.status}`);
        (error as Error & { status?: number }).status = response.status;
        throw error;
      }
      return (await response.json()) as T;
    } catch (error) {
      if (attempt === 1 || !isTransientError(error)) throw error;
    }
  }
  throw new Error("Supabase request failed");
}

export function getPublicSupabaseConfig(): PublicSupabaseConfig | null {
  const url = (
    import.meta.env.PUBLIC_SUPABASE_URL ??
    import.meta.env.NEXT_PUBLIC_SUPABASE_URL
  )?.trim();
  const key = (
    import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  )?.trim();

  return url && key ? { url: url.replace(/\/+$/, ""), key } : null;
}

export async function fetchSupabaseRest<T>(
  pathWithQuery: string,
  ttlMs = 60_000,
): Promise<T> {
  const config = getPublicSupabaseConfig();
  if (!config) {
    throw new Error("Supabase public config is not set");
  }

  const now = Date.now();
  const cached = responseCache.get(pathWithQuery);
  if (cached && cached.expiresAt > now) {
    return cached.data as T;
  }

  const existingRequest = inFlightRequests.get(pathWithQuery);
  if (existingRequest) {
    return existingRequest as Promise<T>;
  }

  const request = (async () => {
    let data: T;
    try {
      data = await requestSupabase<T>(`${config.url}/rest/v1/${pathWithQuery}`, config.key);
    } catch (error) {
      // Keep the last successful response briefly during an upstream outage.
      // Do not extend its expiry: deleted/unpublished data must not live forever.
      if (isTransientError(error) && cached && Date.now() < cached.expiresAt + staleGraceMs) {
        return cached.data as T;
      }
      throw error;
    }
    responseCache.set(pathWithQuery, {
      data,
      expiresAt: Date.now() + ttlMs,
    });
    return data;
  })();

  inFlightRequests.set(pathWithQuery, request);
  try {
    return await request;
  } finally {
    inFlightRequests.delete(pathWithQuery);
  }
}
