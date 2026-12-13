(function () {
  var script = document.currentScript;
  var site = script && script.dataset.siteId;
  if (!site || window.analyticsOptOut || navigator.doNotTrack === "1" || navigator.globalPrivacyControl) return;
  var endpoint;
  try { endpoint = new URL('/api/analytics/track', script.src).href; } catch (_) { return; }
  function uuid() {
    if (!window.crypto || !crypto.getRandomValues) return null;
    if (crypto.randomUUID) return crypto.randomUUID();
    var b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.from(b, function (x) { return x.toString(16).padStart(2, '0'); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }
  var visitor = uuid(), session = uuid();
  if (!visitor || !session) return;
  try {
    var vk = 'analytics_visitor_' + site, sk = 'analytics_session_' + site;
    visitor = localStorage.getItem(vk) || visitor;
    localStorage.setItem(vk, visitor);
    var previous = JSON.parse(sessionStorage.getItem(sk) || 'null');
    if (previous && Date.now() - previous.time < 1800000) session = previous.id;
    sessionStorage.setItem(sk, JSON.stringify({ id: session, time: Date.now() }));
  } catch (_) {}
  var eventId = uuid();
  if (!eventId) return;
  var device = /iPad|Tablet/i.test(navigator.userAgent) ? 'tablet' : /Mobile|Android|iPhone/i.test(navigator.userAgent) ? 'mobile' : 'desktop';
  var referrer = null;
  try { if (document.referrer) referrer = new URL(document.referrer).origin; } catch (_) {}
  var payload = JSON.stringify({ siteId: site, eventId: eventId, visitorId: visitor, sessionId: session, path: location.pathname, title: document.title.slice(0, 200), referrer: referrer, deviceType: device });
  try { fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: payload, keepalive: true, credentials: 'omit' }).catch(function () {}); } catch (_) {}
})();
