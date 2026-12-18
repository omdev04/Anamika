export default function ProductDetailLoading() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse px-4 py-8 sm:px-6 lg:px-8">
      <div className="h-4 w-48 rounded bg-brand-surface" />
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="aspect-square w-full rounded-3xl border border-brand-border bg-brand-surface" />
        <div className="space-y-4">
          <div className="h-4 w-28 rounded bg-brand-surface" />
          <div className="h-8 w-3/4 rounded bg-brand-surface" />
          <div className="h-7 w-32 rounded bg-brand-surface" />
          <div className="h-24 w-full rounded-2xl bg-brand-surface" />
          <div className="flex gap-2">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="h-11 w-14 rounded-xl bg-brand-surface" />
            ))}
          </div>
          <div className="h-12 w-full rounded-full bg-brand-surface" />
        </div>
      </div>
    </div>
  );
}
