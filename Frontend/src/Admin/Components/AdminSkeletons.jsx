const SkeletonBlock = ({ className = "" }) => (
  <div
    aria-hidden="true"
    className={`motion-safe:animate-pulse rounded bg-[var(--brand-border)]/60 ${className}`}
  />
);

export const AdminTableSkeleton = ({ rows = 6, columns = 5, rowClassName = "" }) => (
  <div role="status" aria-label="Loading records" aria-busy="true" className="overflow-hidden rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] shadow-sm">
    <div className="flex items-center gap-4 bg-[var(--brand-primary-dark)] px-4 py-4">
      {Array.from({ length: columns }, (_, index) => (
        <SkeletonBlock key={index} className={`h-3 ${index === 0 ? "w-10" : "flex-1"} bg-white/25`} />
      ))}
    </div>
    <div className="divide-y divide-[var(--brand-border)]/50 px-4">
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} aria-hidden="true" className={`flex min-h-[68px] items-center gap-4 py-3 ${rowClassName}`}>
          {Array.from({ length: columns }, (_, column) => (
            <SkeletonBlock key={column} className={`${column === 0 ? "h-8 w-8 shrink-0 rounded-full" : "h-4 flex-1"} ${column === columns - 1 ? "max-w-16" : ""}`} />
          ))}
        </div>
      ))}
    </div>
  </div>
);

export const AdminCardGridSkeleton = ({ count = 6, columns = "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3" }) => (
  <div role="status" aria-label="Loading records" aria-busy="true" className={`grid gap-4 ${columns}`}>
    {Array.from({ length: count }, (_, index) => (
      <article key={index} aria-hidden="true" className="overflow-hidden rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-4 shadow-sm">
        <SkeletonBlock className="aspect-[16/9] w-full rounded-xl" />
        <SkeletonBlock className="mt-4 h-4 w-3/4" />
        <SkeletonBlock className="mt-3 h-3 w-1/2" />
        <SkeletonBlock className="mt-5 h-9 w-full rounded-lg" />
      </article>
    ))}
  </div>
);

export const AdminFormSkeleton = ({ fields = 6 }) => (
  <div role="status" aria-label="Loading settings" aria-busy="true" className="space-y-5 rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5 shadow-sm sm:p-7">
    <div className="grid gap-5 sm:grid-cols-2">
      {Array.from({ length: fields }, (_, index) => (
        <div key={index} aria-hidden="true" className="space-y-2">
          <SkeletonBlock className="h-3 w-1/3" />
          <SkeletonBlock className="h-11 w-full rounded-xl" />
        </div>
      ))}
    </div>
    <SkeletonBlock className="h-10 w-32 rounded-lg" />
  </div>
);

export const AdminDetailSkeleton = () => (
  <div role="status" aria-label="Loading details" aria-busy="true" className="space-y-5">
    <SkeletonBlock className="h-10 w-40 rounded-xl" />
    <div className="grid gap-5 lg:grid-cols-2">
      <SkeletonBlock className="h-72 rounded-2xl" />
      <div className="space-y-4 rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5">
        <SkeletonBlock className="h-7 w-3/4" />
        <SkeletonBlock className="h-4 w-1/2" />
        {[0, 1, 2, 3].map((item) => <SkeletonBlock key={item} className="h-12 w-full rounded-xl" />)}
      </div>
    </div>
  </div>
);

export { SkeletonBlock as AdminSkeletonBlock };
