import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronRight,
  Cookie,
  Database,
  Eye,
  FileCheck2,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Link } from "react-router-dom";
import PageContainer from "./PageContainer";
import PageHeader from "./PageHeader";

const policySections = [
  {
    id: "information",
    title: "Information we collect",
    icon: Database,
    paragraphs: [
      "When you create an account, place an order, or contact us, we may collect details such as your name, email address, phone number, and delivery address. We also keep the information needed to manage your orders and account.",
    ],
  },
  {
    id: "use",
    title: "How we use your information",
    icon: Eye,
    paragraphs: [
      "We use your information to operate your account, process and deliver orders, provide customer support, and maintain the shopping features you choose to use, such as your cart and wishlist.",
      "We may also use it to keep the website reliable, protect customers and our services, and meet applicable legal requirements.",
    ],
  },
  {
    id: "sharing",
    title: "How your information is protected",
    icon: LockKeyhole,
    paragraphs: [
      "We do not sell or share your personal information with third parties. We take reasonable steps to protect information handled through our website and limit access to people who need it to support store operations.",
      "No website or electronic storage method can be guaranteed completely secure. Please keep your account credentials private and contact us if you suspect unauthorized use of your account.",
    ],
  },
  {
    id: "storage",
    title: "Website storage and cookies",
    icon: Cookie,
    paragraphs: [
      "Your browser may store essential information that helps the website work as expected, such as keeping your session or shopping preferences available. You can manage cookies and site data through your browser settings; disabling them may affect some features.",
    ],
  },
  {
    id: "choices",
    title: "Your choices",
    icon: UserRound,
    paragraphs: [
      "You can review and update account details from your profile. If you need help correcting or removing information associated with your account, contact our team and we will review your request.",
      "Some information may need to be retained where it is required to complete an order, resolve a dispute, or meet legal obligations.",
    ],
  },
  {
    id: "updates",
    title: "Changes to this policy",
    icon: FileCheck2,
    paragraphs: [
      "We may update this policy as our website or services change. The latest version will be published on this page. Please review it from time to time.",
    ],
  },
];

const PrivacyPolicy = () => {
  const contentRef = useRef(null);
  const [isWideLayout, setIsWideLayout] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 640px)");
    const updateLayout = () => setIsWideLayout(mediaQuery.matches);

    updateLayout();
    mediaQuery.addEventListener("change", updateLayout);
    return () => mediaQuery.removeEventListener("change", updateLayout);
  }, []);

  const scrollToSection = (event, sectionId) => {
    const panel = contentRef.current;
    const target = panel?.querySelector(`#${sectionId}`);

    if (!panel || !target || !isWideLayout) {
      return;
    }

    event.preventDefault();
    const top =
      target.getBoundingClientRect().top -
      panel.getBoundingClientRect().top +
      panel.scrollTop;
    panel.scrollTo({ top: top - 8, behavior: "smooth" });
  };

  return (
    <main className="bg-[var(--brand-background)]">
    <PageHeader title="Privacy Policy" />

    <section className="py-8 sm:py-12">
      <PageContainer>
        <div className="w-full">
          <div className="relative overflow-hidden rounded-[24px] border border-[var(--brand-gold)]/55 bg-gradient-to-br from-white via-white to-[var(--brand-gold-light)]/15 p-5 shadow-[0_12px_34px_rgba(74,15,53,0.08)] sm:p-8">
            <div className="pointer-events-none absolute -right-10 -top-12 h-48 w-48 rounded-full border border-[var(--brand-gold)]/20" />
            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--brand-primary)] to-[var(--brand-primary-dark)] text-[var(--brand-gold-light)] shadow-lg">
                <ShieldCheck size={32} strokeWidth={1.7} />
              </span>
              <div>
                <p className="text-xs font-black uppercase tracking-[0.2em] text-[var(--brand-gold-dark)]">
                  Your trust matters
                </p>
                <h2 className="mt-1 font-serif text-2xl font-bold text-[var(--brand-primary-dark)] sm:text-3xl">
                  Your privacy, handled with care
                </h2>
                <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--brand-muted)] sm:text-base">
                  This policy explains what information Fashion Hub &amp; Dress
                  Studio may collect when you use our website and how we use it
                  to support your shopping experience.
                </p>
              </div>
            </div>
          </div>

          <div
            className="mt-7 grid items-start gap-6 lg:gap-8"
            style={
              isWideLayout
                ? { gridTemplateColumns: "minmax(180px, 0.3fr) minmax(0, 0.7fr)" }
                : undefined
            }
          >
            <aside
              className="h-fit rounded-[20px] border border-[var(--brand-gold)]/50 bg-white p-5 shadow-[0_8px_24px_rgba(74,15,53,0.06)]"
              style={isWideLayout ? { position: "sticky", top: "1.5rem" } : undefined}
            >
              <h2 className="font-serif text-xl font-bold text-[var(--brand-primary-dark)]">
                On this page
              </h2>
              <div className="mt-3 h-px w-14 bg-[var(--brand-gold)]" />
              <nav aria-label="Privacy policy sections" className="mt-4 grid gap-1">
                {policySections.map((section, index) => (
                  <a
                    key={section.id}
                    href={`#${section.id}`}
                    onClick={(event) => scrollToSection(event, section.id)}
                    className="group flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-[var(--brand-text)] transition hover:bg-[var(--brand-background)] hover:text-[var(--brand-primary)]"
                  >
                    <span className="text-xs font-bold text-[var(--brand-gold-dark)]">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="flex-1">{section.title}</span>
                    <ChevronRight
                      size={14}
                      className="text-[var(--brand-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--brand-primary)]"
                    />
                  </a>
                ))}
              </nav>

              <div className="mt-5 rounded-xl border border-[var(--brand-gold)]/35 bg-[var(--brand-background)] p-4">
                <p className="text-sm font-bold text-[var(--brand-primary-dark)]">
                  Have a privacy question?
                </p>
                <Link
                  to="/contactus"
                  className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-[var(--brand-primary)] hover:text-[var(--brand-gold-dark)]"
                >
                  Contact our team
                  <ArrowUpRight size={14} />
                </Link>
              </div>
            </aside>

            <div
              ref={contentRef}
              className="space-y-4"
              style={
                isWideLayout
                  ? {
                      height: "min(60vh, 600px)",
                      minHeight: "360px",
                      overflowY: "auto",
                      overscrollBehavior: "contain",
                      paddingRight: "0.75rem",
                    }
                  : undefined
              }
            >
              {policySections.map((section, index) => {
                const Icon = section.icon;

                return (
                  <section
                    key={section.id}
                    id={section.id}
                    className="scroll-mt-28 rounded-[20px] border border-[var(--brand-gold)]/40 bg-white p-5 shadow-[0_8px_24px_rgba(74,15,53,0.045)] sm:p-6"
                  >
                    <div className="flex items-start gap-4">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-primary)]/8 text-[var(--brand-primary)]">
                        <Icon size={21} strokeWidth={1.8} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[var(--brand-gold-dark)]">
                          Section {String(index + 1).padStart(2, "0")}
                        </p>
                        <h2 className="mt-1 font-serif text-xl font-bold text-[var(--brand-primary-dark)] sm:text-2xl">
                          {section.title}
                        </h2>
                        <div className="mt-3 space-y-3 text-sm leading-7 text-[var(--brand-text)] sm:text-base">
                          {section.paragraphs.map((paragraph) => (
                            <p key={paragraph}>{paragraph}</p>
                          ))}
                        </div>
                      </div>
                    </div>
                  </section>
                );
              })}

              <section className="rounded-[20px] border border-[var(--brand-gold)]/55 bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] p-5 text-white shadow-[0_10px_26px_rgba(74,15,53,0.15)] sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-serif text-xl font-bold sm:text-2xl">
                      Need to reach us?
                    </h2>
                    <p className="mt-1 text-sm text-white/80">
                      We’re happy to help with questions about your information.
                    </p>
                  </div>
                  <a
                    href="mailto:info@fashionhub.com"
                    className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-[var(--brand-gold-light)] bg-[var(--brand-gold-light)] px-5 text-sm font-bold text-[var(--brand-primary-dark)] transition hover:bg-white"
                  >
                    <Mail size={16} />
                    Email us
                  </a>
                </div>
              </section>
            </div>
          </div>
        </div>
      </PageContainer>
    </section>
    </main>
  );
};

export default PrivacyPolicy;
