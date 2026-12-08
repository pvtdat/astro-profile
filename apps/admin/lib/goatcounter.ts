export type VisitStat = {
  label: string;
  path: string;
  count: string;
  source: "api" | "counter-json" | "unavailable";
};

const normalizePath = (pathname: string) => {
  if (!pathname || pathname === "/") return "/";
  return pathname.replace(/\/+$/, "");
};

const formatCount = (value: unknown): string | undefined => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value.toLocaleString("en-US");
  }
  if (typeof value === "string" && value.trim()) {
    const numeric = Number(value.replace(/,/g, "").trim());
    if (Number.isFinite(numeric)) {
      return numeric.toLocaleString("en-US");
    }
    return value.trim();
  }
  return undefined;
};

async function fetchPublicCounterJson(
  baseUrl: string,
  path: string,
): Promise<string | undefined> {
  const encodedPath = encodeURIComponent(normalizePath(path));
  const response = await fetch(`${baseUrl}/counter/${encodedPath}.json`, {
    cache: "no-store",
    signal: AbortSignal.timeout(3_000),
  });
  if (!response.ok) return undefined;
  const payload = (await response.json()) as {
    count?: string | number;
    count_unique?: string | number;
  };
  return formatCount(payload.count);
}

async function fetchApiHits(
  baseUrl: string,
  token: string,
  start: string,
  paths: string[],
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const params = new URLSearchParams();
  params.set("start", start);
  params.set("path_by_name", "true");
  params.set("limit", "100");
  for (const path of paths) {
    params.append("include_paths", normalizePath(path));
  }

  const response = await fetch(
    `${baseUrl}/api/v0/stats/hits?${params.toString()}`,
    {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(3_000),
    },
  );
  if (!response.ok) {
    throw new Error(`GoatCounter API HTTP ${response.status}`);
  }

  const payload = (await response.json()) as {
    hits?: Array<Record<string, unknown>>;
    stats?: Array<Record<string, unknown>>;
  };
  const rows = payload.hits ?? payload.stats ?? [];
  for (const row of rows) {
    const rawPath = row.path ?? row.event;
    const rawCount = row.count ?? row.hits ?? row.total;
    if (typeof rawPath !== "string") continue;
    const formatted = formatCount(rawCount);
    if (formatted) {
      result.set(normalizePath(rawPath), formatted);
    }
  }
  return result;
}

export async function loadVisitStats(): Promise<VisitStat[]> {
  const baseUrl = (
    process.env.PUBLIC_GOATCOUNTER_URL ??
    process.env.NEXT_PUBLIC_GOATCOUNTER_URL ??
    "https://datpham.goatcounter.com"
  ).replace(/\/+$/, "");

  const profilePath = normalizePath(
    process.env.GOATCOUNTER_PROFILE_PATH ?? "/astro-profile",
  );
  const certificatesPath = normalizePath(
    process.env.GOATCOUNTER_CERTIFICATES_PATH ?? `${profilePath}/certificates`,
  );

  const token = process.env.GOATCOUNTER_API_TOKEN?.trim();
  const start = process.env.GOATCOUNTER_API_START ?? "2026-01-01T00:00:00Z";

  let apiCounts = new Map<string, string>();
  if (token) {
    try {
      apiCounts = await fetchApiHits(baseUrl, token, start, [
        certificatesPath,
        profilePath,
      ]);
    } catch (error) {
      console.warn("Failed to load GoatCounter API stats:", error);
    }
  }

  const targets = [
    { label: "Certificates visits", path: certificatesPath },
    { label: "Profile visits", path: profilePath },
  ];

  return Promise.all(
    targets.map(async (target) => {
      const apiCount = apiCounts.get(target.path);
      if (apiCount !== undefined) {
        return {
          label: target.label,
          path: target.path,
          count: apiCount,
          source: "api" as const,
        };
      }

      try {
        const jsonCount = await fetchPublicCounterJson(baseUrl, target.path);
        if (jsonCount !== undefined) {
          return {
            label: target.label,
            path: target.path,
            count: jsonCount,
            source: "counter-json" as const,
          };
        }
      } catch (error) {
        console.warn(
          `Failed to load GoatCounter counter JSON for ${target.path}:`,
          error,
        );
      }

      return {
        label: target.label,
        path: target.path,
        count: "N/A",
        source: "unavailable" as const,
      };
    }),
  );
}
