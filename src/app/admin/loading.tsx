export default function AdminLoading() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-3 w-28 rounded bg-brand-surface" />
          <div className="h-7 w-56 rounded bg-brand-surface" />
        </div>
        <div className="h-10 w-36 rounded-full bg-brand-surface" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-28 rounded-2xl border border-brand-border bg-white p-5">
            <div className="h-3 w-24 rounded bg-brand-surface" />
            <div className="mt-4 h-7 w-20 rounded bg-brand-surface" />
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-brand-border bg-white p-6 space-y-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="h-10 w-full rounded-xl bg-brand-surface" />
        ))}
      </div>
    </div>
  );
}
