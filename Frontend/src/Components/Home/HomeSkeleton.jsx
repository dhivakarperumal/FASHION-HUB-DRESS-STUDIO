const HomeSkeleton = ({ className = "" }) => (
  <div
    aria-hidden="true"
    className={`motion-safe:animate-pulse rounded bg-[var(--brand-border)]/60 ${className}`}
  />
);

export default HomeSkeleton;
