import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { originAllowed, validatePayload } from "@/lib/analytics/validation.mjs";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const contentType = request.headers.get("content-type")?.split(";")[0];
  if (!origin || !["text/plain", "application/json"].includes(contentType ?? "")) return new Response(null, { status: 400 });
  if (/bot|crawler|spider|headless/i.test(request.headers.get("user-agent") ?? "")) return new Response(null, { status: 204 });
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 8192) return new Response(null, { status: 413 });
  const reader = request.body?.getReader();
  if (!reader) return new Response(null, { status: 400 });
  let bytes = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > 8192) { await reader.cancel(); return new Response(null, { status: 413 }); }
    chunks.push(value);
  }
  let payload;
  try { payload = validatePayload(JSON.parse(Buffer.concat(chunks).toString("utf8"))); }
  catch { return new Response(null, { status: 400 }); }
  if (!payload) return new Response(null, { status: 400 });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const salt = process.env.ANALYTICS_HASH_SECRET;
  if (!url || !key || !salt || salt.length < 32) return new Response(null, { status: 503 });
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: site, error } = await supabase.from("analytics_sites").select("id,domain,enabled").eq("site_key", payload.siteId).maybeSingle();
  if (error) { console.error("Analytics site lookup failed"); return new Response(null, { status: 503 }); }
  if (!site?.enabled || !originAllowed(origin, site.domain)) return new Response(null, { status: 403 });
  const hash = (value: string) => createHash("sha256").update(`${salt}:${site.id}:${value}`).digest("hex");
  const result = await supabase.rpc("analytics_record_pageview", {
    p_site_id: site.id, p_event_id: payload.eventId, p_visitor_hash: hash(payload.visitorId),
    p_session_hash: hash(payload.sessionId), p_path: payload.path, p_title: payload.title,
    p_referrer: payload.referrerHost, p_device: payload.deviceType,
  });
  if (result.error) { console.error("Analytics insert failed"); return new Response(null, { status: 503 }); }
  return new Response(null, { status: result.data ? 204 : 429, headers: { "Access-Control-Allow-Origin": origin, Vary: "Origin", "Cache-Control": "no-store" } });
}
