export default function LoadingAnalytics() {
  return <div aria-label="Loading analytics" className="animate-pulse space-y-6"><div className="h-10 w-48 bg-slate-200" /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((n) => <div key={n} className="h-28 bg-slate-200" />)}</div><div className="h-48 bg-slate-200" /></div>;
}
