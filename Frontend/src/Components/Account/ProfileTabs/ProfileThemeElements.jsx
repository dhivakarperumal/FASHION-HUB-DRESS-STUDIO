import { useId } from "react";

export const RoyalHeaderSwoop = () => {
  const swoopId = useId();
  return (
    <svg
      viewBox="0 0 420 80"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute right-0 top-0 h-full w-[58%] opacity-90"
    >
      <defs>
        <linearGradient id={`${swoopId}-fill`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="rgba(255,215,155,0)" />
          <stop offset="55%" stopColor="rgba(248,214,162,0.28)" />
          <stop offset="100%" stopColor="rgba(255,232,190,0.12)" />
        </linearGradient>
        <linearGradient id={`${swoopId}-line`} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="rgba(232,182,80,0)" />
          <stop offset="45%" stopColor="#f3cd72" />
          <stop offset="100%" stopColor="#d99c2e" />
        </linearGradient>
      </defs>
      <path d="M40 80 Q210 68 355 0 L420 0 L420 80 Z" fill={`url(#${swoopId}-fill)`} />
      <path d="M40 80 Q210 68 355 0" fill="none" stroke={`url(#${swoopId}-line)`} strokeWidth="2.5" />
    </svg>
  );
};

export const FiligreeDivider = ({ className = "my-5" }) => (
  <div aria-hidden="true" className={`mx-auto flex w-full items-center justify-center gap-2 ${className}`}>
    <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#d9a946]/70 to-[#c89020]" />
    <svg width="24" height="10" viewBox="0 0 28 12" fill="none" className="shrink-0 text-[#c99021]">
      <path d="M14 1L17.2 6L14 11L10.8 6L14 1Z" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M10.5 6C7.8 3.2 4.6 3.5 2.5 6C4.6 8.5 7.8 8.8 10.5 6Z" stroke="currentColor" strokeWidth="1.05" strokeLinejoin="round" />
      <path d="M17.5 6C20.2 3.2 23.4 3.5 25.5 6C23.4 8.5 20.2 8.8 17.5 6Z" stroke="currentColor" strokeWidth="1.05" strokeLinejoin="round" />
      <circle cx="14" cy="6" r="1.2" fill="currentColor" />
    </svg>
    <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#d9a946]/70 to-[#c89020]" />
  </div>
);

export const RoyalHeaderBadge = ({ icon: Icon, size = 18 }) => (
  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#f3d17a]/75 bg-[#fffaf0]/12 text-[#f7da8a] shadow-[inset_0_1px_2px_rgba(255,244,210,0.3)]">
    <Icon size={size} strokeWidth={2.1} aria-hidden="true" />
  </span>
);
