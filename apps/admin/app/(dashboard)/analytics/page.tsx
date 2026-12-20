import { analyticsAdmin } from "@/lib/analytics/admin";
import { createSite, setSiteEnabled, updateSiteDomain } from "./actions";

export const dynamic = "force-dynamic";

type View = { path: string; referrer_host: string | null; device_type: string | null; visitor_id: string | null; created_at: string };
type Site = { id: string; name: string; domain: string; site_key: string; enabled: boolean };
type Params = { site?: string; period?: string; from?: string; to?: string };

function countBy(items: View[], key: (item: View) => string) {
  const counts = new Map<string, number>();
  for (const item of items) { const value = key(item); counts.set(value, (counts.get(value) || 0) + 1); }
  return Array.from(counts, ([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count).slice(0, 10);
}

function Breakdown({ title, rows }: { title: string; rows: { label: string; count: number }[] }) {
  return <section className="border border-[var(--line)] bg-white p-5"><h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500">{title}</h2>{rows.length ? <ul className="divide-y divide-slate-100">{rows.map((row) => <li key={row.label} className="flex items-center justify-between gap-4 py-2 text-sm"><span className="min-w-0 break-all">{row.label}</span><strong>{row.count.toLocaleString()}</strong></li>)}</ul> : <p className="text-sm text-slate-500">No data in this period.</p>}</section>;
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const db = await analyticsAdmin();
  const params = await searchParams;
  const { data, error } = await db.from("analytics_sites").select("id,name,domain,site_key,enabled").order("created_at");
  if (error) throw new Error("Could not load analytics sites. Check migration and server configuration.");
  const sites = (data || []) as Site[];
  const site = sites.find((item) => item.id === params.site) || sites[0];
  const now = new Date();
  const period = ["24h", "7d", "30d", "custom"].includes(params.period || "") ? params.period! : "7d";
  let to = now;
  let from = new Date(now.getTime() - (period === "24h" ? 1 : period === "30d" ? 30 : 7) * 86400000);
  let rangeError = "";
  if (period === "custom") {
    const validDate = (s: string | undefined) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
    if (!validDate(params.from) || !validDate(params.to)) rangeError = "Choose valid start and end dates.";
    else {
      from = new Date(`${params.from}T00:00:00Z`);
      to = new Date(new Date(`${params.to}T00:00:00Z`).getTime() + 86400000);
      if (to <= from || to.getTime() - from.getTime() > 90 * 86400000) rangeError = "Choose a range of 1–90 days.";
    }
  }
  const views: View[] = [];
  let sessions = 0, active = 0;
  if (site && !rangeError) {
    // Explicit cap: never silently report partial unique counts or breakdowns.
    for (let offset = 0; offset <= 20000; offset += 1000) {
      const result = await db.from("analytics_pageviews").select("path,referrer_host,device_type,visitor_id,created_at").eq("site_id", site.id).gte("created_at", from.toISOString()).lt("created_at", to.toISOString()).order("created_at", { ascending: true }).order("id", { ascending: true }).range(offset, offset + 999);
      if (result.error) throw new Error("Could not load analytics pageviews.");
      if (offset === 20000 && result.data.length) { rangeError = "This range exceeds 20,000 pageviews. Choose a shorter range."; break; }
      views.push(...result.data as View[]);
      if (result.data.length < 1000) break;
    }
    const [sessionCount, realtimeCount] = await Promise.all([
      db.from("analytics_sessions").select("id", { count: "exact", head: true }).eq("site_id", site.id).gte("started_at", from.toISOString()).lt("started_at", to.toISOString()),
      db.from("analytics_sessions").select("id", { count: "exact", head: true }).eq("site_id", site.id).gte("last_seen_at", new Date(now.getTime() - 5 * 60000).toISOString()),
    ]);
    if (sessionCount.error || realtimeCount.error) throw new Error("Could not load analytics sessions.");
    sessions = sessionCount.count || 0;
    active = realtimeCount.count || 0;
  }
  const visitors = new Set(views.map((v) => v.visitor_id).filter(Boolean)).size;
  const daily = new Map<string, number>();
  for (const view of views) { const day = view.created_at.slice(0, 10); daily.set(day, (daily.get(day) || 0) + 1); }
  const max = Math.max(1, ...daily.values());
  const field = "border border-[var(--line)] bg-white px-3 py-2 text-sm";
  return <section className="space-y-8">
    <header><p className="display mb-3 text-xs uppercase tracking-[0.2em] text-moss">Traffic</p><h1 className="text-4xl font-extrabold tracking-tight">Analytics</h1><p className="mt-2 text-sm text-slate-500">Self-hosted pageviews · UTC</p></header>
    <form className="flex flex-wrap items-end gap-3" method="get">
      <label className="grid gap-1 text-xs font-bold">Site<select name="site" defaultValue={site?.id} className={field}>{sites.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.domain})</option>)}</select></label>
      <label className="grid gap-1 text-xs font-bold">Period<select name="period" defaultValue={period} className={field}><option value="24h">Last 24 hours</option><option value="7d">Last 7 days</option><option value="30d">Last 30 days</option><option value="custom">Custom dates (UTC)</option></select></label>
      <label className="grid gap-1 text-xs font-bold">From<input name="from" type="date" defaultValue={params.from} className={field} /></label>
      <label className="grid gap-1 text-xs font-bold">To<input name="to" type="date" defaultValue={params.to} className={field} /></label>
      <button className="bg-ink px-4 py-2 text-sm font-bold text-white">Apply</button>
    </form>
    {!site ? <p className="border border-[var(--line)] bg-white p-5 text-sm">No sites yet. Create one below.</p> : rangeError ? <p role="alert" className="border border-red-200 bg-red-50 p-4 text-sm text-red-800">{rangeError}</p> : <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">{[["Pageviews", views.length.toLocaleString()], ["Unique visitors", visitors.toLocaleString()], ["Sessions started", sessions.toLocaleString()], ["Pages / session", sessions ? (views.length / sessions).toFixed(2) : "—"], ["Active sessions · 5 min", active.toLocaleString()]].map(([label, value]) => <div key={label} className="border border-[var(--line)] bg-white p-5"><p className="display text-3xl text-moss">{value}</p><p className="mt-3 text-sm font-semibold text-slate-600">{label}</p></div>)}</div>
      <section className="border border-[var(--line)] bg-white p-5"><h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500">Daily pageviews · UTC</h2>{daily.size ? <div className="space-y-2">{Array.from(daily).map(([day, count]) => <div key={day} className="flex items-center gap-3 text-xs"><span className="w-20 shrink-0">{day}</span><div className="h-3 bg-moss" style={{ width: `${Math.max(1, count / max * 70)}%` }} /><span>{count}</span></div>)}</div> : <p className="text-sm text-slate-500">No pageviews in this period.</p>}</section>
      <div className="grid gap-4 lg:grid-cols-3"><Breakdown title="Top pages" rows={countBy(views, (v) => v.path)} /><Breakdown title="Referrers" rows={countBy(views, (v) => v.referrer_host || "Direct / None")} /><Breakdown title="Devices" rows={countBy(views, (v) => v.device_type || "unknown")} /></div>
      <p className="text-xs leading-relaxed text-slate-500">Visitors are distinct first-party identifiers, not a count of people. Sessions start after 30 minutes without a pageview in a tab. Pages/session divides pageviews in the selected period by sessions started in that period. Active sessions had a pageview in the last five minutes. Basic bot filtering applies.</p>
    </>}
    <section className="space-y-4 border border-[var(--line)] bg-white p-5"><h2 className="text-lg font-bold">Manage sites</h2>
      {sites.map((s) => <div key={s.id} className="flex flex-wrap items-end justify-between gap-4 border-t border-slate-100 pt-4">
        <div className="min-w-0"><p className="font-semibold">{s.name} · {s.domain} <span className="text-xs text-slate-500">{s.enabled ? "Enabled" : "Disabled"}</span></p><p className="mt-1 break-all text-xs text-slate-500">Public site key: {s.site_key}</p></div>
        <div className="flex flex-wrap items-end gap-3">
          <form action={updateSiteDomain} className="flex flex-wrap items-end gap-2"><input type="hidden" name="id" value={s.id} /><label className="grid gap-1 text-xs font-bold">Hostname<input name="domain" type="text" required maxLength={253} defaultValue={s.domain} className={field} /></label><button className="border border-ink px-3 py-2 text-xs font-bold">Save hostname</button></form>
          <form action={setSiteEnabled}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="enabled" value={String(!s.enabled)} /><button className="border border-ink px-3 py-2 text-xs font-bold">{s.enabled ? "Disable" : "Enable"}</button></form>
        </div>
      </div>)}
      <p className="text-xs text-slate-500">Changing a hostname keeps this site's key and historical data. New pageviews are accepted only from the new hostname.</p>
      <form action={createSite} className="flex flex-wrap items-end gap-3 border-t border-slate-100 pt-4"><label className="grid gap-1 text-xs font-bold">Site name<input name="name" required maxLength={100} className={field} /></label><label className="grid gap-1 text-xs font-bold">Hostname<input name="domain" required placeholder="example.com" className={field} /></label><button className="bg-ink px-4 py-2 text-sm font-bold text-white">Create site</button></form>
    </section>
  </section>;
}
