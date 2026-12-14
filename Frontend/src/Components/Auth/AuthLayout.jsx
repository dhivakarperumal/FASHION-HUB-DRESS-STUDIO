import { Gem, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";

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
  children
}) {
  if (splitLayout) {
    return (
      <main className="min-h-screen bg-[var(--brand-surface)] lg:h-screen lg:overflow-hidden">
        <div className="flex min-h-screen w-full bg-[var(--brand-surface)] lg:h-full lg:min-h-0 lg:overflow-hidden">
          <aside className={`relative hidden min-h-full flex-none flex-col justify-between overflow-hidden bg-[var(--brand-primary-dark)] p-10 text-[var(--brand-surface)] lg:flex xl:p-14 ${wideFormPanel ? "lg:w-1/2" : "lg:w-[62%]"}`}>
            <img
              src="/images/loginbanner.png"
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-[var(--brand-primary-dark)]/55 via-[var(--brand-primary-dark)]/20 to-[var(--brand-primary-dark)]/65" />
            <div className="relative flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl border border-[var(--brand-surface)]/20 bg-[var(--brand-surface)]/10 text-[var(--brand-gold)] backdrop-blur-sm">
                <Gem size={22} />
              </span>
              <div>
                <p className="text-sm font-black tracking-[0.16em]">FASHION HUB</p>
                <p className="mt-0.5 text-xs text-[var(--brand-surface)]/75">A legacy of fine jewellery</p>
              </div>
            </div>

            <div className="relative max-w-xl py-10">
              <span className="inline-flex rounded-full border border-[var(--brand-primary)]/50 bg-[var(--brand-primary)]/30 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--brand-primary)] backdrop-blur-sm">
                Fine jewellery · Trusted for generations
              </span>
              <h2 className="mt-6 text-4xl font-black leading-tight tracking-tight xl:text-5xl">
                Timeless elegance for <span className="text-[var(--brand-gold)]">every occasion.</span>
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-6 text-[var(--brand-surface)]/80 xl:text-base">
                Discover a better way to manage your jewellery shop, serve customers, and keep every detail in harmony.
              </p>
              <div className="mt-7 flex flex-wrap gap-2">
                {["Gold", "Diamond", "Silver"].map((item) => (
                  <span key={item} className="rounded-full bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-[var(--brand-primary-dark)]">
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="relative rounded-2xl border border-[var(--brand-surface)]/25 bg-[var(--brand-surface)]/10 p-4 shadow-lg shadow-emerald-950/10 backdrop-blur-md sm:p-5">
              <h3 className="mb-5 text-center text-3xl font-black tracking-tight xl:text-4xl">Welcome to Fashion Hub</h3>
              <div className="grid grid-cols-3 gap-3 text-center">
              {[
                { label: "Secure access", icon: <ShieldCheck size={19} /> },
                { label: "Shop management", icon: <Gem size={19} /> },
                { label: "Trusted support", icon: <ShieldCheck size={19} /> }
              ].map((feature) => (
                <div key={feature.label} className="flex flex-col items-center gap-2 text-xs font-semibold text-[var(--brand-surface)]/90">
                  <span className="text-[var(--brand-gold)]">{feature.icon}</span>
                  {feature.label}
                </div>
              ))}
              </div>
            </div>
          </aside>

          <section className={`flex w-full min-w-0 flex-col lg:h-full lg:min-h-0 lg:flex-none lg:rounded-l-[5rem] ${wideFormPanel ? "bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-surface)] px-2 py-4 sm:px-3 sm:py-5 lg:ml-0 lg:px-4 lg:py-5 xl:px-5 lg:w-1/2" : "bg-[var(--brand-surface)] px-5 py-5 sm:px-8 sm:py-7 lg:ml-0 lg:px-10 lg:py-8 xl:px-14 lg:w-[38%]"}`}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 lg:hidden">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-[var(--brand-primary-dark)] text-[var(--brand-gold)]">
                  <Gem size={19} />
                </span>
                <span className="text-xs font-black tracking-[0.12em] text-[var(--brand-primary-dark)]">FASHION HUB</span>
              </div>
              <div className="ml-auto text-right text-xs text-[var(--brand-muted)] sm:text-sm">
                <span>{alternatePrompt} </span>
                <Link to={alternateTo} className="font-bold text-[var(--brand-primary-dark)] hover:text-[var(--brand-primary-dark)] hover:underline">
                  {alternateLabel}
                </Link>
              </div>
            </div>

            <div className={`flex justify-center ${wideFormPanel ? "mt-2 lg:mt-1" : "mt-4 lg:mt-2"}`}>
              <img src="/Images/logo.png" alt="Fashion Hub" className={wideFormPanel ? "h-14 w-36 object-contain sm:h-16 sm:w-40" : "h-20 w-48 object-contain sm:h-24 sm:w-56"} />
            </div>

            {!hideHeader && (
              <header className={`shrink-0 text-center ${minimalHeader ? "mb-1 mt-1" : wideFormPanel ? "mb-3 mt-2" : "mb-5 mt-3"}`}>
                {!minimalHeader && <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--brand-primary)]">{eyebrow}</p>}
                <h1 className={`font-bold tracking-tight text-[var(--brand-primary-dark)] ${minimalHeader ? "mt-0 text-xl sm:text-2xl" : `mt-2 ${wideFormPanel ? "text-xl sm:text-2xl" : "text-2xl sm:text-3xl"}`}`}>{title}</h1>
                {!minimalHeader && <p className={`mx-auto max-w-md text-sm text-[var(--brand-text)] ${wideFormPanel ? "mt-1 leading-5" : "mt-2 leading-6"}`}>{subtitle}</p>}
              </header>
            )}

            <div className={`w-full flex-1 lg:min-h-0 lg:overflow-hidden ${contentClassName}`}>{children}</div>

            {!hideFooter && (
              <footer className="flex shrink-0 items-center justify-center gap-2 pt-5 text-center text-[11px] text-[var(--brand-muted)]">
                <ShieldCheck size={17} className="shrink-0 text-[var(--brand-primary)]" />
                <span>Your data is safe with us</span>
                <span className="mx-1 h-4 w-px bg-[var(--brand-primary)]" />
                <span>Trusted by Gold Retailers Across India</span>
              </footer>
            )}
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className={`${fixedHeight ? "h-screen overflow-hidden" : "min-h-screen"} bg-[var(--brand-surface)] p-3 sm:p-5 lg:p-8`}>
      <div className={`mx-auto flex max-w-[920px] overflow-hidden rounded-[28px] border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] shadow-[0_24px_80px_rgba(var(--brand-text-rgb), 0.14)] ${fixedHeight ? "h-full min-h-0" : "min-h-[calc(100vh-1.5rem)] sm:min-h-[calc(100vh-2.5rem)] lg:min-h-[calc(100vh-4rem)]"}`}>
        <section className={`flex w-full min-w-0 flex-col bg-[var(--brand-surface)] ${fixedHeight ? "min-h-0 overflow-hidden px-3 py-3 sm:px-5 sm:py-4 lg:px-6 lg:py-5 xl:px-7" : "px-4 py-5 sm:px-7 sm:py-7 lg:px-10 lg:py-9 xl:px-14"}`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--brand-primary-dark)] text-[var(--brand-gold)]">
                <Gem size={20} />
              </span>
              <span className="text-xs font-black tracking-[0.14em] text-[var(--brand-primary-dark)]">FASHION HUB</span>
            </div>
            <div className="ml-auto text-right text-xs text-[var(--brand-muted)] sm:text-sm">
              <span>{alternatePrompt} </span>
              <Link to={alternateTo} className="font-bold text-[var(--brand-gold)] hover:text-[var(--brand-gold)] hover:underline">
                {alternateLabel}
              </Link>
            </div>
          </div>

          {!hideHeader && (
            <header className={`shrink-0 ${fixedHeight ? "mb-3 mt-3 lg:mt-4" : "mb-6 mt-7 sm:mb-8 lg:mt-10"}`}>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--brand-primary)]">{eyebrow}</p>
              {fixedHeight && <span className="mt-2 block h-0.5 w-32 bg-gradient-to-r from-[var(--brand-gold)] to-[var(--brand-gold)]" />}
              <h1 className={`mt-2 font-semibold tracking-tight text-[var(--brand-primary-dark)] ${fixedHeight ? "text-2xl sm:text-3xl" : "text-3xl sm:text-4xl"}`}>{title}</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--brand-text)]">{subtitle}</p>
            </header>
          )}

          <div className={`w-full ${fixedHeight ? "min-h-0 flex-1" : ""} ${contentClassName}`}>{children}</div>

          <footer className={`shrink-0 text-center text-[11px] text-[var(--brand-muted)] ${fixedHeight ? "flex items-center justify-center gap-2 pt-2" : "mt-auto pt-6"}`}>
            {fixedHeight ? (
              <>
                <ShieldCheck size={17} className="shrink-0 text-[var(--brand-primary)]" />
                <span>Your data is safe with us</span>
                <span className="mx-2 h-5 w-px bg-[var(--brand-gold)]" />
                <span>Trusted by Gold Retailers Across India</span>
              </>
            ) : "Protected access · Shop applications are reviewed before approval"}
          </footer>
        </section>
      </div>
    </main>
  );
}
