"use client";

export default function AnalyticsError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <section className="space-y-4"><h1 className="text-3xl font-bold">Analytics unavailable</h1><p className="text-sm text-slate-600">Check the server configuration and database, then try again.</p><button onClick={reset} className="bg-ink px-4 py-2 text-sm font-bold text-white">Retry</button></section>;
}
