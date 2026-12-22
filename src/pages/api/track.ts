import type { APIRoute } from "astro";

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const endpoint = process.env.ANALYTICS_API_URL || "https://admin.pvtdat.io.vn/api/analytics/track";
  if (Number(request.headers.get("content-length") || 0) > 8192) {
    return new Response(null, { status: 413 });
  }
  const body = await request.arrayBuffer();
  if (body.byteLength > 8192) return new Response(null, { status: 413 });
  const headers = new Headers();
  for (const name of ["content-type", "origin", "user-agent"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  try {
    const upstream = await fetch(endpoint, {
      method: "POST",
      headers,
      body,
    });
    return new Response(null, {
      status: upstream.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return new Response(null, {
      status: 502,
      headers: { "Cache-Control": "no-store" },
    });
  }
};
