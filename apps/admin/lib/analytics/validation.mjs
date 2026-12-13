const id = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validatePayload(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { siteId, eventId, visitorId, sessionId, path, title, referrer, deviceType } = value;
  if (typeof siteId !== "string" || !/^[a-zA-Z0-9_-]{16,128}$/.test(siteId)) return null;
  if (![eventId, visitorId, sessionId].every((v) => typeof v === "string" && id.test(v))) return null;
  if (typeof path !== "string" || path.length > 2048 || !path.startsWith("/") || path.startsWith("//") || /[\u0000-\u001f\\]/.test(path)) return null;
  if (title != null && (typeof title !== "string" || title.length > 200)) return null;
  if (referrer != null && (typeof referrer !== "string" || referrer.length > 2048)) return null;
  if (!["desktop", "mobile", "tablet", "unknown"].includes(deviceType)) return null;
  let referrerHost = null;
  if (referrer) {
    try {
      const url = new URL(referrer);
      if (!["http:", "https:"].includes(url.protocol)) return null;
      referrerHost = url.hostname.slice(0, 253).toLowerCase();
    } catch { return null; }
  }
  return { siteId, eventId, visitorId, sessionId, path: path.split(/[?#]/, 1)[0], title: title || null, referrerHost, deviceType };
}

export function originAllowed(origin, domain) {
  try {
    const url = new URL(origin);
    return ["http:", "https:"].includes(url.protocol) && url.origin === origin && url.hostname.toLowerCase() === domain.toLowerCase();
  } catch { return false; }
}
