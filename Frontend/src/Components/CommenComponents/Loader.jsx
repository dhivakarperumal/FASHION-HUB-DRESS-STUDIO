import React from "react";
import { Shirt } from "lucide-react";

const Loader = () => (
  <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--brand-surface)] px-6 text-[var(--brand-primary-dark)]">
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-[var(--brand-accent)]/15 blur-3xl"
    />
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -bottom-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-[var(--brand-gold-light)]/20 blur-3xl"
    />

    <section className="relative flex w-full max-w-sm flex-col items-center px-8 py-12 text-center">
      <div className="relative mb-7 flex h-28 w-28 items-center justify-center">
        <span className="absolute inset-0 rounded-full border-2 border-[var(--brand-surface)]" />
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-[var(--brand-primary-dark)] border-r-[var(--brand-gold-light)]" />
        <div className="flex h-[5.25rem] w-[5.25rem] items-center justify-center overflow-hidden rounded-full bg-[var(--brand-surface)] p-2.5 shadow-sm ring-1 ring-[var(--brand-surface)]">
          <img
            src="/Images/logo.png"
            alt="Fashion Hub & Dress Studio"
            className="h-full w-full object-contain"
          />
        </div>
      </div>

      <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-surface)] bg-[var(--brand-surface)] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--brand-primary-dark)] shadow-xs">
        <Shirt size={12} className="text-[var(--brand-accent)]" />
        Dress Studio
      </span>

      <p className="font-serif text-2xl font-semibold tracking-wide text-[var(--brand-primary-dark)]">
        Fashion Hub
      </p>
      <p className="mt-2 text-sm text-[var(--brand-muted)]">
        Curating your signature style…
      </p>

      <div className="mt-8 flex items-center gap-2" role="status" aria-label="Loading">
        {[0, 1, 2].map((dot) => (
          <span
            key={dot}
            className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--brand-primary-dark)]"
            style={{ animationDelay: `${dot * 0.16}s` }}
          />
        ))}
      </div>
    </section>
  </main>
);

export default Loader;
