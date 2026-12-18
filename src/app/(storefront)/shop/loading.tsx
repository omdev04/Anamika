export default function ShopLoading() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="border-b border-brand-border pb-6">
        <div className="h-3 w-32 rounded bg-brand-surface" />
        <div className="mt-2 h-8 w-56 rounded bg-brand-surface" />
        <div className="mt-3 h-4 w-full max-w-xl rounded bg-brand-surface" />
        <div className="mt-5 flex flex-wrap gap-2">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-9 w-28 rounded-full bg-brand-surface" />
          ))}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-4">
        <div className="hidden h-[420px] rounded-2xl border border-brand-border bg-white p-5 lg:block" />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-3 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="overflow-hidden rounded-2xl border border-brand-border bg-white p-3">
              <div className="aspect-[4/5] w-full rounded-xl bg-brand-surface" />
              <div className="mt-3 h-4 w-4/5 rounded bg-brand-surface" />
              <div className="mt-2 h-3 w-1/2 rounded bg-brand-surface" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
