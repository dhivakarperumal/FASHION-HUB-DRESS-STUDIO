import { useEffect, useState } from "react";
import {
  ArrowRight,
  Baby,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  Cookie,
  Database,
  Eye,
  ExternalLink,
  FileCheck2,
  Headphones,
  History,
  LockKeyhole,
  Mail,
  Share2,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Link } from "react-router-dom";
import PageContainer from "./PageContainer";
import PageHeader from "./PageHeader";

const policySections = [
  {
    id: "information",
    num: "01",
    title: "Information We Collect",
    icon: Database,
    bullets: [
      "When you create an account or place an order, we may collect details such as your name, email address, phone number, and delivery address.",
      "We keep the information needed to manage your account, orders, and the shopping features you choose to use.",
    ],
  },
  {
    id: "use",
    num: "02",
    title: "How We Use Your Information",
    icon: Eye,
    bullets: [
      "We use your information to operate your account, process and deliver orders, and provide customer support.",
      "We use relevant information to maintain features such as your cart and wishlist, keep the website reliable, protect customers and our services, and meet applicable legal requirements.",
    ],
  },
  {
    id: "sharing",
    num: "03",
    title: "Sharing Your Information",
    icon: Share2,
    bullets: [
      "We do not sell or share your personal information with third parties.",
      "Information is used for store operations such as account management, order processing, delivery, and customer support.",
    ],
  },
  {
    id: "storage",
    num: "04",
    title: "Website Storage and Cookies",
    icon: Cookie,
    bullets: [
      "Your browser may store essential information that helps the website work as expected, such as keeping your session or shopping preferences available.",
      "You can manage cookies and site data through your browser settings. Disabling them may affect some website features.",
    ],
  },
  {
    id: "security",
    num: "05",
    title: "How Your Information Is Protected",
    icon: LockKeyhole,
    bullets: [
      "We take reasonable steps to protect information handled through our website and limit access to people who need it to support store operations.",
      "No website or electronic storage method can be guaranteed completely secure. Please keep your account credentials private and contact us if you suspect unauthorized use.",
    ],
  },
  {
    id: "retention",
    num: "06",
    title: "Data Retention",
    icon: History,
    bullets: [
      "We retain information as needed to manage your account and orders, provide support, resolve issues, and meet applicable legal or operational requirements.",
      "When information is no longer needed for these purposes, it may be deleted or de-identified where appropriate.",
    ],
  },
  {
    id: "account",
    num: "07",
    title: "Managing Your Account",
    icon: UserRound,
    bullets: [
      "You can review and update your account details from your profile.",
      "Keep your account credentials private and contact us if you suspect someone has used your account without permission.",
    ],
  },
  {
    id: "choices",
    num: "08",
    title: "Your Privacy Choices",
    icon: ShieldCheck,
    bullets: [
      "You may contact us to request help correcting or removing personal information associated with your account.",
      "Some information may need to be retained where required to complete an order, resolve a dispute, or meet legal obligations.",
    ],
  },
  {
    id: "children",
    num: "09",
    title: "Children's Privacy",
    icon: Baby,
    bullets: [
      "Our website is intended for customers and general audiences. A parent or guardian should supervise a child's use of the website.",
      "If you believe a child has provided personal information to us, please contact our team so we can review the concern.",
    ],
  },
  {
    id: "external-links",
    num: "10",
    title: "External Links",
    icon: ExternalLink,
    bullets: [
      "Our website may link to external websites or social platforms. Those services have their own privacy practices and policies.",
      "Please review the privacy information of an external service before sharing personal information with it.",
    ],
  },
  {
    id: "updates",
    num: "11",
    title: "Changes to This Policy",
    icon: FileCheck2,
    bullets: [
      "We may update this policy as our website or services change. The latest version will be published on this page; please review it from time to time.",
    ],
  },
  {
    id: "contact",
    num: "12",
    title: "Contact Us",
    icon: Mail,
    bullets: [
      "For questions about this policy or your personal information, contact Fashion Hub & Dress Studio at info@fashionhub.com or call +91 98765 43210.",
    ],
  },
];

const PrivacyPolicy = () => {
  const [activeSection, setActiveSection] = useState("information");
  const [isWideLayout, setIsWideLayout] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 640px)");
    const updateLayout = () => setIsWideLayout(mediaQuery.matches);

    updateLayout();
    mediaQuery.addEventListener("change", updateLayout);
    return () => mediaQuery.removeEventListener("change", updateLayout);
  }, []);

  const navigateToSection = (event, id) => {
    event.preventDefault();
    setActiveSection(id);

    const target = document.getElementById(`privacy-${id}`);
    if (!target) return;

    window.scrollTo({
      top: target.getBoundingClientRect().top + window.scrollY - 96,
      behavior: "smooth",
    });
  };

  return (
    <main className="bg-[var(--brand-background)] pb-8">
      <PageHeader title="Privacy Policy" />
      <PageContainer className="pt-4 sm:pt-5">
        <div
          className="mt-4 grid items-start gap-3"
          style={
            isWideLayout
            ? { gridTemplateColumns: "minmax(0, 1fr) minmax(0, 3fr)" }
              : undefined
          }
        >
          <aside
            className="rounded-2xl border border-[var(--brand-border)] bg-white p-2 shadow-[0_3px_12px_rgba(74,15,53,0.06)]"
            style={
              isWideLayout
                ? { position: "sticky", top: "1.25rem" }
                : undefined
            }
          >
            <div className="flex items-center gap-3 rounded-xl bg-[var(--brand-background)] px-3 py-2.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-gold-light)]/35 text-[var(--brand-primary)]">
                <ClipboardList size={23} aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-[var(--brand-primary-dark)]">
                  Quick Navigation
                </h2>
                <p className="text-[11px] text-[var(--brand-muted)]">
                  Browse policy sections
                </p>
              </div>
            </div>

            <nav
              aria-label="Privacy policy sections"
              className="mt-2 grid max-h-56 grid-cols-1 gap-y-1 overflow-y-auto sm:max-h-none"
              style={
                isWideLayout
                  ? { maxHeight: "min(45vh, 360px)" }
                  : undefined
              }
            >
              {policySections.map(({ id, num, title }) => (
                <a
                  key={id}
                  href={`#privacy-${id}`}
                  onClick={(event) => navigateToSection(event, id)}
                  aria-current={activeSection === id ? "location" : undefined}
                  className={`flex min-w-0 items-center gap-2 rounded-lg border-b border-[var(--brand-border)] px-2 py-2.5 text-[11px] transition sm:text-xs ${
                    activeSection === id
                      ? "bg-[var(--brand-gold-light)]/25 font-bold text-[var(--brand-primary)]"
                      : "text-[var(--brand-text)] hover:bg-[var(--brand-background)] hover:text-[var(--brand-primary)]"
                  }`}
                >
                  <span className="shrink-0 font-semibold text-[var(--brand-gold-dark)]">
                    {num}
                  </span>
                  <span className="truncate">{title}</span>
                  {activeSection === id && (
                    <ChevronRight
                      size={14}
                      className="ml-auto shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </a>
              ))}
            </nav>

            <div className="mt-3 rounded-xl bg-[var(--brand-background)] p-3">
              <div className="flex items-start gap-2.5">
                <Headphones
                  size={26}
                  className="mt-0.5 shrink-0 text-[var(--brand-primary)]"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="text-xs font-extrabold text-[var(--brand-primary-dark)]">
                    Need Assistance?
                  </h3>
                  <p className="mt-0.5 text-[10px] leading-4 text-[var(--brand-muted)]">
                    Have a question about your privacy? Our team is here to help.
                  </p>
                </div>
              </div>
              <Link
                to="/contactus"
                className="mt-2 flex items-center justify-center gap-2 rounded-full border border-[var(--brand-primary)] bg-white px-3 py-2 text-[11px] font-bold text-[var(--brand-primary)] transition hover:bg-[var(--brand-primary)] hover:text-white"
              >
                Contact Support
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </aside>

          <div className="min-w-0 space-y-3">
            <section className="flex flex-col gap-3 rounded-2xl border border-[var(--brand-gold)]/40 bg-white p-4 shadow-[0_3px_12px_rgba(74,15,53,0.06)] sm:flex-row sm:items-center sm:px-5 sm:py-3.5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--brand-gold-light)]/30 text-[var(--brand-primary)] sm:h-[58px] sm:w-[58px]">
                <ShieldCheck size={28} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-extrabold leading-tight text-[var(--brand-primary-dark)] sm:text-xl">
                  Your Privacy Matters
                </h2>
                <p className="mt-0.5 text-xs leading-[1.4] text-[var(--brand-text)] sm:text-[13px]">
                  Fashion Hub &amp; Dress Studio respects your privacy. This
                  policy explains what information we may collect and how we
                  use it to support your shopping experience.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2 border-t border-[var(--brand-border)] pt-2 text-xs sm:ml-2 sm:border-l sm:border-t-0 sm:py-1 sm:pl-5 sm:pr-1">
                <CalendarDays
                  size={23}
                  className="text-[var(--brand-primary)]"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-bold text-[var(--brand-primary-dark)]">
                    Last Updated
                  </p>
                  <p className="text-[var(--brand-muted)]">15 Dec 2026</p>
                </div>
              </div>
            </section>

            {policySections.map(({ id, num, icon: Icon, title, bullets }) => (
              <section
                id={`privacy-${id}`}
                key={id}
                className="scroll-mt-24 grid grid-cols-[62px_minmax(0,1fr)] gap-x-3 gap-y-1.5 rounded-2xl border border-[var(--brand-border)] bg-white px-3.5 py-3 shadow-[0_3px_12px_rgba(74,15,53,0.06)] sm:grid-cols-[68px_minmax(0,1fr)] sm:gap-x-4 sm:px-5 sm:py-3"
              >
                <div className="row-span-2 flex flex-col items-center gap-1.5 border-r border-[var(--brand-gold)]/50 pr-3">
                  <span className="flex h-7 w-11 items-center justify-center rounded-lg bg-gradient-to-r from-[var(--brand-primary)] to-[var(--brand-primary-dark)] text-xs font-extrabold text-white">
                    {num}
                  </span>
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--brand-background)] text-[var(--brand-primary)]">
                    <Icon size={23} aria-hidden="true" />
                  </span>
                </div>
                <h2 className="self-center text-sm font-extrabold leading-5 text-[var(--brand-primary-dark)] sm:text-base">
                  {title}
                </h2>
                <ul className="min-w-0 space-y-1">
                  {bullets.map((bullet) => (
                    <li
                      key={bullet}
                      className="flex items-start gap-2 text-[11px] leading-[1.45] text-[var(--brand-text)] sm:text-xs"
                    >
                      <span
                        className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand-gold-dark)]"
                        aria-hidden="true"
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}

            <section className="relative flex min-h-[100px] flex-col justify-center gap-4 overflow-hidden rounded-2xl bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[var(--brand-accent)] px-5 py-4 text-white shadow-sm sm:min-h-[112px] sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="relative z-10 flex items-start gap-3">
                <Headphones
                  size={40}
                  className="shrink-0 text-[var(--brand-gold-light)]"
                  aria-hidden="true"
                />
                <div className="max-w-md">
                  <h2 className="text-lg font-extrabold leading-tight sm:text-xl">
                    Still Have Questions?
                  </h2>
                  <p className="mt-1 text-[11px] leading-4 text-white/90 sm:text-xs">
                    Contact our support team if you have questions about this
                    privacy policy or your account information.
                  </p>
                </div>
              </div>
              <Link
                to="/contactus"
                className="relative z-10 inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-[var(--brand-primary)] shadow transition hover:bg-[var(--brand-gold-light)] sm:self-center"
              >
                Contact Us
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </section>
          </div>
        </div>
      </PageContainer>
    </main>
  );
};

export default PrivacyPolicy;
