export default function StorefrontLoading() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="h-[260px] w-full rounded-3xl bg-brand-surface sm:h-[340px]" />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="h-28 rounded-2xl border border-brand-border bg-white p-4">
            <div className="h-10 w-10 rounded-xl bg-brand-surface" />
            <div className="mt-3 h-3 w-3/4 rounded bg-brand-surface" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="overflow-hidden rounded-2xl border border-brand-border bg-white p-3">
            <div className="aspect-[4/5] w-full rounded-xl bg-brand-surface" />
            <div className="mt-3 h-4 w-4/5 rounded bg-brand-surface" />
            <div className="mt-2 h-3 w-1/2 rounded bg-brand-surface" />
          </div>
        ))}
      </div>
    </div>
  );
}
