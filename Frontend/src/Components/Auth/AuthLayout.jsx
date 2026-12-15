import { ArrowLeft, ShieldCheck, Shirt, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

const STUDIO_HIGHLIGHTS = ["Bridal & Festive", "Designer Dresses", "Custom Tailoring"];

const TRUST_FEATURES = [
  { label: "Protected Access", detail: "Encrypted sign-in", icon: ShieldCheck },
  { label: "Curated Wardrobe", detail: "Fresh studio edits", icon: Shirt },
  { label: "Studio Concierge", detail: "Dedicated support", icon: Sparkles },
];

export default function AuthLayout({
  eyebrow,
  title,
  subtitle,
  alternatePrompt,
  alternateLabel,
  alternateTo,
  contentClassName = "",
  fixedHeight = false,
  hideHeader = false,
  hideFooter = false,
  minimalHeader = false,
  splitLayout = false,
  wideFormPanel = false,
  children,
}) {
  if (splitLayout) {
    return (
      <main className="relative min-h-screen bg-[var(--brand-background)] text-[var(--brand-text)] lg:h-screen lg:min-h-[640px] lg:overflow-hidden">
        <div className="flex min-h-screen w-full lg:h-full lg:min-h-0">
          {/* Left Editorial Showcase */}
          <aside
            className={`relative hidden min-h-full flex-none flex-col justify-between overflow-hidden bg-[#2A071E] p-8 text-[var(--brand-surface)] lg:flex xl:p-12 ${
              wideFormPanel ? "lg:w-1/2" : "lg:w-[54%] xl:w-[56%]"
            }`}
          >
            {/* Studio Showcase Background Image */}
            <img
              src="/Images/welcome.png"
              alt="Fashion Hub & Dress Studio collection"
              className="absolute inset-0 h-full w-full scale-[1.02] object-cover object-[78%_22%]"
            />

            {/* Editorial Plum & Warm Vignette Scrims */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#240519]/92 via-[#3F0B2D]/72 to-[#4A0F35]/35"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#1F0415]/90 via-transparent to-[#240519]/75"
            />

            {/* Subtle Ambient Gold Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-24 top-1/4 h-72 w-72 rounded-full bg-[var(--brand-gold)]/15 blur-3xl"
            />

            {/* Ornamental Inner Frame */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-5 rounded-[28px] border border-[var(--brand-gold)]/25"
            />

            {/* Top Brand Row */}
            <div className="relative z-10 flex items-center justify-between gap-4">
              <Link to="/" className="group flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-xl border border-[var(--brand-gold)]/40 bg-[#240519]/60 text-[var(--brand-gold-light)] shadow-lg backdrop-blur-md transition-transform duration-300 group-hover:scale-105">
                  <Sparkles size={20} />
                </span>
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-[var(--brand-surface)]">
                    Fashion Hub
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium tracking-[0.14em] text-[var(--brand-gold-light)]/90">
                    DRESS STUDIO &amp; BOUTIQUE
                  </p>
                </div>
              </Link>

              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-surface)]/25 bg-[#240519]/50 px-3.5 py-1.5 text-xs font-semibold text-[var(--brand-surface)]/90 backdrop-blur-md transition-all hover:border-[var(--brand-gold-light)]/60 hover:bg-[#240519]/75 hover:text-[var(--brand-gold-light)]"
              >
                <ArrowLeft size={14} />
                Back to Store
              </Link>
            </div>

            {/* Center Editorial Copy */}
            <div className="relative z-10 max-w-xl py-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--brand-gold-light)]/40 bg-[#240519]/65 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--brand-gold-light)] backdrop-blur-md">
                <Sparkles size={12} />
                Curated Couture · Signature Style
              </span>

              <h2 className="mt-5 font-serif text-4xl font-semibold leading-[1.15] tracking-tight text-[var(--brand-surface)] xl:text-5xl">
                Timeless elegance for{" "}
                <span className="gold-text italic font-bold">every celebration.</span>
              </h2>

              <p className="mt-4 max-w-md text-sm leading-relaxed text-[var(--brand-surface)]/85 xl:text-[15px]">
                Step into your boutique workspace and wardrobe showcase—crafted for effortless styling, seamless orders, and unforgettable silhouettes.
              </p>

              <div className="mt-6 flex flex-wrap gap-2.5">
                {STUDIO_HIGHLIGHTS.map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-[var(--brand-gold)]/35 bg-[#240519]/60 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[var(--brand-surface)]/95 backdrop-blur-sm"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>

            {/* Bottom Glassmorphic Trust Bar */}
            <div className="relative z-10 rounded-2xl border border-[var(--brand-gold)]/25 bg-[#240519]/60 p-4 shadow-2xl backdrop-blur-md">
              <div className="grid grid-cols-3 divide-x divide-[var(--brand-surface)]/15">
                {TRUST_FEATURES.map((feature) => {
                  const Icon = feature.icon;
                  return (
                    <div
                      key={feature.label}
                      className="flex flex-col items-center px-3 text-center"
                    >
                      <span className="mb-1.5 grid h-8 w-8 place-items-center rounded-full border border-[var(--brand-gold)]/35 bg-[var(--brand-gold)]/10 text-[var(--brand-gold-light)]">
                        <Icon size={16} />
                      </span>
                      <span className="text-xs font-semibold text-[var(--brand-surface)]">
                        {feature.label}
                      </span>
                      <span className="mt-0.5 text-[11px] text-[var(--brand-surface)]/65">
                        {feature.detail}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Right Form Canvas */}
          <section
            className={`relative flex w-full min-w-0 flex-col justify-between overflow-y-auto border-l border-[var(--brand-gold)]/20 bg-gradient-to-br from-[#FFFDF7] via-[#FFFFFF] to-[#FCF4E4] px-5 py-5 sm:px-8 sm:py-6 lg:h-full lg:min-h-0 lg:flex-none lg:px-10 xl:px-12 ${
              wideFormPanel ? "lg:w-1/2" : "lg:w-[46%] xl:w-[44%]"
            }`}
          >
            {/* Soft Ambient Accents */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[var(--brand-primary)]/[0.06] blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-[var(--brand-gold)]/[0.12] blur-3xl"
            />

            {/* Top Utility Row */}
            <div className="relative z-10 flex items-center justify-between gap-2">
              <Link to="/" className="flex shrink-0 items-center gap-2 lg:hidden">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[var(--brand-primary-dark)] to-[var(--brand-primary)] text-[var(--brand-gold-light)] shadow-sm">
                  <Sparkles size={17} />
                </span>
                <div className="leading-tight">
                  <span className="block whitespace-nowrap text-xs font-black tracking-[0.12em] text-[var(--brand-primary-dark)]">
                    FASHION HUB
                  </span>
                  <span className="block whitespace-nowrap text-[10px] font-medium text-[var(--brand-muted)]">
                    Dress Studio
                  </span>
                </div>
              </Link>

              <Link
                to="/"
                className="hidden items-center gap-1.5 text-xs font-semibold text-[var(--brand-muted)] transition-colors hover:text-[var(--brand-primary)] lg:inline-flex"
              >
                <ArrowLeft size={14} />
                Storefront
              </Link>

              {alternateTo && (
                <div className="ml-auto text-right text-xs text-[var(--brand-muted)] sm:text-sm">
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

            {/* Main Centered Content */}
            <div className={`relative z-10 my-auto w-full py-4 ${contentClassName}`}>
              {/* Brand Logo */}
              <div className="mb-4 flex justify-center">
                <div className="relative flex items-center justify-center">
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 scale-125 rounded-full bg-[radial-gradient(circle,rgba(212,160,23,0.18),transparent_70%)] blur-md"
                  />
                  <img
                    src="/Images/logo.png"
                    alt="Fashion Hub & Dress Studio"
                    className={
                      wideFormPanel
                        ? "relative h-16 w-40 object-contain sm:h-20 sm:w-48"
                        : "relative h-20 w-48 object-contain drop-shadow-sm sm:h-24 sm:w-56"
                    }
                  />
                </div>
              </div>

              {!hideHeader && (
                <header
                  className={`shrink-0 text-center ${
                    minimalHeader ? "mb-2" : "mb-4"
                  }`}
                >
                  {!minimalHeader && eyebrow && (
                    <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--brand-primary)]">
                      {eyebrow}
                    </p>
                  )}
                  <h1
                    className={`font-serif font-bold tracking-tight text-[var(--brand-primary-dark)] ${
                      minimalHeader ? "text-xl sm:text-2xl" : "mt-1.5 text-2xl sm:text-3xl"
                    }`}
                  >
                    {title}
                  </h1>
                  {!minimalHeader && subtitle && (
                    <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[var(--brand-muted)]">
                      {subtitle}
                    </p>
                  )}
                </header>
              )}

              <div className="w-full">{children}</div>
            </div>

            {/* Footer */}
            {!hideFooter && (
              <footer className="relative z-10 flex shrink-0 flex-wrap items-center justify-center gap-2 pt-3 text-center text-[11px] text-[var(--brand-muted)]">
                <ShieldCheck size={15} className="shrink-0 text-[var(--brand-primary)]" />
                <span>Encrypted sign-in</span>
                <span aria-hidden="true" className="h-3.5 w-px bg-[var(--brand-border)]" />
                <span>Fashion Hub &amp; Dress Studio</span>
              </footer>
            )}
          </section>
        </div>
      </main>
    );
  }

  return (
    <main
      className={`${
        fixedHeight ? "h-screen overflow-hidden" : "min-h-screen"
      } bg-[var(--brand-background)] p-3 sm:p-5 lg:p-8`}
    >
      <div
        className={`mx-auto flex max-w-[920px] overflow-hidden rounded-[28px] border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-[0_24px_80px_rgba(74,15,53,0.12)] ${
          fixedHeight
            ? "h-full min-h-0"
            : "min-h-[calc(100vh-1.5rem)] sm:min-h-[calc(100vh-2.5rem)] lg:min-h-[calc(100vh-4rem)]"
        }`}
      >
        <section
          className={`flex w-full min-w-0 flex-col bg-[var(--brand-surface)] ${
            fixedHeight
              ? "min-h-0 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5"
              : "px-4 py-5 sm:px-7 sm:py-7 lg:px-10 lg:py-9 xl:px-14"
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <Link to="/" className="flex items-center gap-2.5">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--brand-primary-dark)] text-[var(--brand-gold-light)]">
                <Sparkles size={18} />
              </span>
              <span className="text-xs font-black tracking-[0.14em] text-[var(--brand-primary-dark)]">
                FASHION HUB
              </span>
            </Link>
            {alternateTo && (
              <div className="ml-auto text-right text-xs text-[var(--brand-muted)] sm:text-sm">
                <span>{alternatePrompt} </span>
                <Link
                  to={alternateTo}
                  className="font-bold text-[var(--brand-primary)] hover:underline"
                >
                  {alternateLabel}
                </Link>
              </div>
            )}
          </div>

          {!hideHeader && (
            <header
              className={`shrink-0 ${
                fixedHeight ? "mb-3 mt-3 lg:mt-4" : "mb-6 mt-7 sm:mb-8 lg:mt-10"
              }`}
            >
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--brand-primary)]">
                {eyebrow}
              </p>
              {fixedHeight && (
                <span className="mt-2 block h-0.5 w-32 bg-gradient-to-r from-[var(--brand-gold)] to-[var(--brand-gold-light)]" />
              )}
              <h1
                className={`mt-2 font-serif font-semibold tracking-tight text-[var(--brand-primary-dark)] ${
                  fixedHeight ? "text-2xl sm:text-3xl" : "text-3xl sm:text-4xl"
                }`}
              >
                {title}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--brand-muted)]">
                {subtitle}
              </p>
            </header>
          )}

          <div className={`w-full ${fixedHeight ? "min-h-0 flex-1" : ""} ${contentClassName}`}>
            {children}
          </div>

          <footer
            className={`shrink-0 text-center text-[11px] text-[var(--brand-muted)] ${
              fixedHeight ? "flex items-center justify-center gap-2 pt-3" : "mt-auto pt-6"
            }`}
          >
            <ShieldCheck size={15} className="shrink-0 text-[var(--brand-primary)]" />
            <span>Encrypted sign-in · Fashion Hub &amp; Dress Studio</span>
          </footer>
        </section>
      </div>
    </main>
  );
}
