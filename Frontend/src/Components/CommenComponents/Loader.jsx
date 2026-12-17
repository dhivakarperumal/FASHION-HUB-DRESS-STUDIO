import React from "react";
import { Shirt, Sparkles } from "lucide-react";

const Loader = () => (
  <main className="relative isolate grid min-h-screen place-items-center overflow-hidden bg-gradient-to-br from-[#fffaf2] via-[var(--brand-background)] to-[#f8eaf2] px-5 py-10 text-[var(--brand-primary-dark)]">
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -left-28 top-[-7rem] h-80 w-80 rounded-full bg-[var(--brand-accent)]/15 blur-3xl"
    />
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -bottom-36 -right-20 h-[26rem] w-[26rem] rounded-full bg-[var(--brand-gold-light)]/25 blur-3xl"
    />
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 opacity-[0.16] [background-image:radial-gradient(var(--brand-primary)_0.7px,transparent_0.7px)] [background-size:22px_22px]"
    />

    <section className="relative w-full max-w-[460px] overflow-hidden rounded-[30px] border border-white/80 bg-white/75 px-7 py-9 text-center shadow-[0_28px_90px_-38px_rgba(74,15,53,0.38)] backdrop-blur-xl sm:px-12 sm:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[var(--brand-gold)]/80 to-transparent" />
      <div className="relative mx-auto mb-8 flex h-40 w-40 items-center justify-center">
        <span className="absolute inset-0 rounded-full border border-dashed border-[var(--brand-gold)]/50 motion-safe:animate-[spin_24s_linear_infinite]" />
        <span className="absolute inset-[9px] rounded-full border border-[var(--brand-primary)]/10" />
        <span className="absolute inset-[3px] rounded-full border-2 border-transparent border-t-[var(--brand-primary)] border-r-[var(--brand-gold)] motion-safe:animate-spin" />
        <span className="absolute -right-1 top-8 grid h-8 w-8 place-items-center rounded-full bg-white text-[var(--brand-gold-dark)] shadow-md ring-1 ring-[var(--brand-border)]">
          <Sparkles size={15} aria-hidden="true" />
        </span>
        <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border border-white bg-white p-3 shadow-[0_10px_30px_rgba(74,15,53,0.12)]">
          <img src="/Images/logo.png" alt="" className="h-full w-full object-contain" />
        </div>
      </div>

      <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--brand-primary)]/10 bg-[var(--brand-primary)]/[0.045] px-3.5 py-1.5 text-[9px] font-extrabold uppercase tracking-[0.22em] text-[var(--brand-primary)]">
        <Shirt size={13} aria-hidden="true" />
        A little style is on its way
      </span>

      <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-[var(--brand-primary-dark)] sm:text-[2.15rem]">
        Curating your
        <span className="mt-1 block italic text-[var(--brand-primary)]">next favorite look.</span>
      </h1>
      <p className="mx-auto mt-3 max-w-xs text-sm leading-6 text-[var(--brand-muted)]">
        A moment while we prepare something lovely for you.
      </p>

      <div className="mx-auto mt-8 max-w-[250px]" role="status" aria-label="Loading">
        <div className="mb-2.5 flex items-center justify-between text-[9px] font-bold uppercase tracking-[0.18em] text-[var(--brand-muted)]">
          <span>Preparing the atelier</span>
          <span className="flex items-center gap-1" aria-hidden="true">
            {[0, 1, 2].map((dot) => (
              <span
                key={dot}
                className="h-1 w-1 rounded-full bg-[var(--brand-gold-dark)] motion-safe:animate-pulse"
                style={{ animationDelay: `${dot * 0.2}s` }}
              />
            ))}
          </span>
        </div>
        <div className="h-1 overflow-hidden rounded-full bg-[var(--brand-border)]/70">
          <div className="h-full w-2/5 rounded-full bg-gradient-to-r from-[var(--brand-primary)] via-[var(--brand-accent)] to-[var(--brand-gold)] motion-safe:animate-pulse" />
        </div>
      </div>

      <p className="mt-8 text-[9px] font-semibold uppercase tracking-[0.28em] text-[var(--brand-muted)]/75">
        Fashion Hub <span className="px-1 text-[var(--brand-gold-dark)]">·</span> Dress Studio
      </p>
    </section>
  </main>
);

export default Loader;
