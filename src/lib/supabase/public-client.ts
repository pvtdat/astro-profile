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
    const response = await fetch(`${config.url}/rest/v1/${pathWithQuery}`, {
      headers: {
        apikey: config.key,
        Authorization: `Bearer ${config.key}`,
      },
      signal: AbortSignal.timeout(4000),
    });

    if (!response.ok) {
      const error = new Error(`Supabase REST HTTP ${response.status}`);
      (error as Error & { status?: number }).status = response.status;
      throw error;
    }

    const data = (await response.json()) as T;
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
