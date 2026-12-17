import { ArrowLeft, ShieldCheck, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

export default function AuthLayout({
  eyebrow,
  title,
  subtitle,
  alternatePrompt,
  alternateLabel,
  alternateTo,
  showcaseBadge = "Festive & Couture Edit",
  showcaseHeadingPrefix = "Elegance tailored for",
  showcaseHeadingHighlight = "every celebration.",
  showcaseDescription = "Curated ethnic silhouettes, designer gowns & effortless studio management.",
  contentClassName = "",
  hideHeader = false,
  hideFooter = false,
  minimalHeader = false,
  splitLayout = false,
  children,
}) {
  if (splitLayout) {
    return (
      <main className="relative flex min-h-dvh w-full items-center justify-center overflow-x-hidden bg-gradient-to-br from-[#FBF6EE] via-[#F7EFE4] to-[#F2E4D5] p-3 sm:p-5 lg:h-dvh lg:overflow-hidden lg:p-6">
        {/* Ambient Studio Lighting */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed -left-32 -top-32 h-96 w-96 rounded-full bg-[var(--brand-primary)]/[0.08] blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none fixed -bottom-32 -right-32 h-96 w-96 rounded-full bg-[var(--brand-gold)]/[0.14] blur-3xl"
        />

        {/* Framed Editorial Split Card */}
        <div className="relative z-10 flex w-full max-w-[1060px] flex-col overflow-hidden rounded-[26px] border border-[#E6D6C1] bg-[var(--brand-surface)] shadow-[0_28px_80px_-20px_rgba(74,15,53,0.22)] lg:h-[min(620px,calc(100dvh-3rem))] lg:flex-row">
          {/* Left Panel: Couture Visual Showcase */}
          <aside className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#360826] via-[#53113B] to-[#26041A] p-7 text-[var(--brand-surface)] lg:flex xl:p-8">
            {/* Subtle Radial Gold Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 top-10 h-64 w-64 rounded-full bg-[var(--brand-gold)]/20 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -left-16 h-64 w-64 rounded-full bg-[var(--brand-accent)]/25 blur-3xl"
            />

            {/* Top Studio Bar */}
            <div className="relative z-10 flex items-center justify-between gap-3">
              <Link to="/" className="group flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl border border-[var(--brand-gold)]/45 bg-[var(--brand-surface)]/10 text-[var(--brand-gold-light)] backdrop-blur-sm transition-transform duration-300 group-hover:scale-105">
                  <Sparkles size={17} />
                </span>
                <div className="leading-tight">
                  <span className="block text-xs font-extrabold uppercase tracking-[0.2em] text-[var(--brand-surface)]">
                    Fashion Hub
                  </span>
                  <span className="block text-[10px] font-medium tracking-[0.14em] text-[var(--brand-gold-light)]/90">
                    DRESS STUDIO
                  </span>
                </div>
              </Link>

              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-surface)]/25 bg-[var(--brand-surface)]/10 px-3 py-1.5 text-[11px] font-semibold text-[var(--brand-surface)]/95 backdrop-blur-sm transition-all hover:border-[var(--brand-gold-light)]/70 hover:bg-[var(--brand-surface)]/15 hover:text-[var(--brand-gold-light)]"
              >
                <ArrowLeft size={13} />
                Explore Store
              </Link>
            </div>

            {/* Clean Framed Studio Photograph (un-muddied) */}
            <div className="relative z-10 my-4 flex-1 min-h-0 overflow-hidden rounded-2xl border border-[var(--brand-gold)]/35 bg-[#2A061D] shadow-2xl">
              <img
                src="/Images/welcome.png"
                alt="Fashion Hub & Dress Studio festive collection"
                className="h-full w-full object-cover object-[78%_18%]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#240418]/85 via-[#240418]/30 to-transparent"
              />
              <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-gold-light)]/40 bg-[#240418]/75 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--brand-gold-light)] backdrop-blur-md">
                  <Sparkles size={11} />
                  {showcaseBadge}
                </span>
              </div>
            </div>

            {/* Minimal Editorial Caption */}
            <div className="relative z-10">
              <h2 className="font-serif text-2xl font-semibold leading-snug tracking-tight text-[var(--brand-surface)] xl:text-[28px]">
                {showcaseHeadingPrefix}{" "}
                <span className="gold-text italic font-bold">{showcaseHeadingHighlight}</span>
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--brand-surface)]/75">
                {showcaseDescription}
              </p>
            </div>
          </aside>

          {/* Right Panel: Clean, Scroll-Free Sign-In Surface */}
          <section className="relative flex w-full flex-col justify-between bg-gradient-to-b from-[#FFFFFF] via-[#FFFFFF] to-[#FDF9F3] px-6 py-5 sm:px-10 sm:py-6 lg:w-1/2 lg:px-11 lg:py-6">
            {/* Top Bar */}
            <div className="flex items-center justify-between gap-2">
              <Link to="/" className="flex items-center gap-2 lg:hidden">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-[var(--brand-primary-dark)] to-[var(--brand-primary)] text-[var(--brand-gold-light)]">
                  <Sparkles size={15} />
                </span>
                <span className="whitespace-nowrap text-xs font-black tracking-[0.14em] text-[var(--brand-primary-dark)]">
                  FASHION HUB
                </span>
              </Link>

              <span className="hidden text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--brand-muted)] lg:inline">
                Boutique Portal
              </span>

              {alternateTo && (
                <div className="ml-auto text-right text-xs text-[var(--brand-muted)]">
                  <span className="hidden sm:inline">{alternatePrompt} </span>
                  <Link
                    to={alternateTo}
                    className="whitespace-nowrap font-bold text-[var(--brand-primary)] underline-offset-4 transition-colors hover:text-[var(--brand-primary-dark)] hover:underline"
                  >
                    {alternateLabel}
                  </Link>
                </div>
              )}
            </div>

            {/* Centered Form Content */}
            <div className={`my-auto w-full py-2 ${contentClassName}`}>
              <div className="mb-2.5 flex justify-center">
                <img
                  src="/Images/logo.png"
                  alt="Fashion Hub & Dress Studio"
                  className="h-16 w-auto object-contain sm:h-[70px]"
                />
              </div>

              {!hideHeader && (
                <header className={`text-center ${minimalHeader ? "mb-2" : "mb-4"}`}>
                  {!minimalHeader && eyebrow && (
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--brand-primary)]">
                      {eyebrow}
                    </p>
                  )}
                  <h1 className="mt-1 font-serif text-2xl font-bold tracking-tight text-[var(--brand-primary-dark)] xl:text-[26px]">
                    {title}
                  </h1>
                  {!minimalHeader && subtitle && (
                    <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-[var(--brand-muted)]">
                      {subtitle}
                    </p>
                  )}
                </header>
              )}

              <div className="w-full">{children}</div>
            </div>

            {/* Minimal Trust Footer */}
            {!hideFooter && (
              <footer className="flex items-center justify-between gap-2 border-t border-[var(--brand-border)]/70 pt-3 text-[11px] text-[var(--brand-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-[var(--brand-primary)]" />
                  Encrypted sign-in
                </span>
                <Link
                  to="/"
                  className="font-semibold text-[var(--brand-primary)] transition-colors hover:text-[var(--brand-primary-dark)] hover:underline lg:hidden"
                >
                  Back to Store
                </Link>
                <span className="hidden lg:inline">Fashion Hub &amp; Dress Studio</span>
              </footer>
            )}
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[var(--brand-background)] p-4">
      <div className="w-full max-w-[520px] rounded-3xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-6 shadow-xl sm:p-8">
        {children}
      </div>
    </main>
  );
}
