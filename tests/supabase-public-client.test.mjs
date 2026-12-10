import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

let moduleId = 0;
async function loadClient() {
  const source = await readFile(new URL("../src/lib/supabase/public-client.ts", import.meta.url), "utf8");
  // Supply the import.meta.env values normally injected by Astro/Vite.
  const { outputText } = ts.transpileModule(source.replaceAll("import.meta.env", JSON.stringify({
    PUBLIC_SUPABASE_URL: "https://test.supabase.co",
    PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-public-key",
  })), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}#${moduleId++}`);
}

test("retries a timeout and caches the successful response", async (t) => {
  const { fetchSupabaseRest } = await loadClient();
  const fetch = t.mock.method(globalThis, "fetch", async () => {
    if (fetch.mock.callCount() === 0) throw new DOMException("Timed out", "TimeoutError");
    return Response.json([{ id: "remote" }]);
  });
  assert.deepEqual(await fetchSupabaseRest("experiences?select=id"), [{ id: "remote" }]);
  assert.deepEqual(await fetchSupabaseRest("experiences?select=id"), [{ id: "remote" }]);
  assert.equal(fetch.mock.callCount(), 2);
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(url, "https://test.supabase.co/rest/v1/experiences?select=id");
  assert.equal(options.headers.apikey, "test-public-key");
  assert.equal(options.headers.Authorization, "Bearer test-public-key");
});

test("deduplicates concurrent requests including retries", async (t) => {
  const { fetchSupabaseRest } = await loadClient();
  const fetch = t.mock.method(globalThis, "fetch", async () => {
    if (fetch.mock.callCount() === 0) return new Response(null, { status: 503 });
    return Response.json([]);
  });
  assert.deepEqual(await Promise.all([fetchSupabaseRest("experiences"), fetchSupabaseRest("experiences")]), [[], []]);
  assert.equal(fetch.mock.callCount(), 2);
});

test("uses stale remote data for transient errors only within the grace period", async (t) => {
  const { fetchSupabaseRest } = await loadClient();
  let now = 0;
  t.mock.method(Date, "now", () => now);
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json([{ id: "cached" }]));
  await fetchSupabaseRest("experiences", 1000);
  now = 1001;
  fetch.mock.mockImplementation(async () => { throw new TypeError("fetch failed"); });
  assert.deepEqual(await fetchSupabaseRest("experiences", 1000), [{ id: "cached" }]);
  now = 301001;
  await assert.rejects(fetchSupabaseRest("experiences", 1000), /fetch failed/);
});

test("does not retry or mask permission errors with stale data", async (t) => {
  const { fetchSupabaseRest } = await loadClient();
  let now = 0;
  t.mock.method(Date, "now", () => now);
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json([{ id: "cached" }]));
  await fetchSupabaseRest("experiences", 1000);
  now = 1001;
  fetch.mock.mockImplementation(async () => new Response(null, { status: 403 }));
  await assert.rejects(fetchSupabaseRest("experiences", 1000), /HTTP 403/);
  assert.equal(fetch.mock.callCount(), 2);
});

test("a successful empty response replaces previously cached content", async (t) => {
  const { fetchSupabaseRest } = await loadClient();
  let now = 0;
  t.mock.method(Date, "now", () => now);
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json([{ id: "main" }]));
  await fetchSupabaseRest("portfolio_hero", 1000);
  now = 1001;
  fetch.mock.mockImplementation(async () => Response.json([]));
  assert.deepEqual(await fetchSupabaseRest("portfolio_hero", 1000), []);
  now = 2002;
  fetch.mock.mockImplementation(async () => { throw new TypeError("fetch failed"); });
  assert.deepEqual(await fetchSupabaseRest("portfolio_hero", 1000), []);
});

test("clears failed in-flight requests so later reads can recover", async (t) => {
  const { fetchSupabaseRest } = await loadClient();
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 503 }));
  await assert.rejects(fetchSupabaseRest("experiences"), /HTTP 503/);
  assert.equal(fetch.mock.callCount(), 2);
  fetch.mock.mockImplementation(async () => Response.json([{ id: "recovered" }]));
  assert.deepEqual(await fetchSupabaseRest("experiences"), [{ id: "recovered" }]);
});
