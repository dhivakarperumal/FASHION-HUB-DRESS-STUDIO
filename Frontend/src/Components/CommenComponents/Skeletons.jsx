export const SkeletonBlock = ({ className = "" }) => (
  <div
    aria-hidden="true"
    className={`motion-safe:animate-pulse rounded bg-[var(--brand-border)]/60 ${className}`}
  />
);

export const ProductGridSkeleton = ({
  count = 8,
  className = "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
}) => (
  <div role="status" aria-label="Loading products" aria-busy="true" className={className}>
    {Array.from({ length: count }, (_, index) => (
      <article
        key={index}
        aria-hidden="true"
        className="overflow-hidden rounded-[18px] border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-[0_8px_22px_rgba(74,15,53,0.05)]"
      >
        <SkeletonBlock className="aspect-square rounded-none" />
        <div className="flex flex-col gap-3 p-3">
          <SkeletonBlock className="h-4 w-4/5" />
          <SkeletonBlock className="h-3 w-1/2" />
          <SkeletonBlock className="h-5 w-2/5" />
          <SkeletonBlock className="h-9 w-full rounded-lg" />
        </div>
      </article>
    ))}
  </div>
);
