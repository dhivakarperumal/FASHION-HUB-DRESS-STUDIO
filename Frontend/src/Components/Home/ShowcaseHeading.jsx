import React from "react";

/**
 * Centered pill heading with horizontal gold accent lines for home showcase sections.
 */
const ShowcaseHeading = ({ title, subtitle, headingId, className = "mb-5 text-center" }) => (
  <header className={className}>
    <div className="relative flex justify-center">
      <span
        aria-hidden="true"
        className="absolute left-0 right-0 top-1/2 h-px bg-gradient-to-r from-transparent via-[var(--brand-gold)] to-transparent"
      />
      <h2
        id={headingId}
        className="relative rounded-full border-2 border-[var(--brand-gold)] bg-gradient-to-b from-[var(--brand-primary)] to-[var(--brand-primary-dark)] px-7 py-1.5 font-serif text-xl font-bold text-[var(--brand-surface)] shadow-[0_4px_12px_rgba(var(--brand-primary-rgb),0.2)] sm:px-9 sm:text-2xl"
      >
        {title}
      </h2>
    </div>
    {subtitle && (
      <p className="mt-2 text-xs font-medium tracking-wide text-[var(--brand-text)] sm:text-sm">
        {subtitle}
      </p>
    )}
  </header>
);

export default ShowcaseHeading;
