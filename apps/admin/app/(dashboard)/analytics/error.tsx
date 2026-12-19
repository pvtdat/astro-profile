"use client";

export default function AnalyticsError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <section className="space-y-4">
    <h1 className="text-3xl font-bold">Analytics unavailable</h1>
    <p className="text-sm text-slate-600">For local setup, add <code>SUPABASE_SERVICE_ROLE_KEY</code> to <code>apps/admin/.env</code>, apply <code>009_analytics.sql</code> in Supabase, then restart the admin server. If those are already set, check the admin terminal for the specific error.</p>
    <button onClick={reset} className="bg-ink px-4 py-2 text-sm font-bold text-white">Retry</button>
  </section>;
}
