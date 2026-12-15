import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ChevronDown,
  Clock3,
  Mail,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  Send,
  UserRound,
  Crown,
  Sparkles,
  Plus,
  Minus,
} from "lucide-react";
import {
  FaFacebookF,
  FaInstagram,
  FaPinterestP,
  FaYoutube,
} from "react-icons/fa";
import PageContainer from "../CommenComponents/PageContainer";

const heroImage =
  "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=1800&q=90";

const locationImage =
  "https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=700&q=88";

const ContactPage = () => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });
  const [openFaq, setOpenFaq] = useState(-1);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const submitMessage = (event) => {
    event.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      toast.error("Please complete all required fields.");
      return;
    }

    toast.success("Thank you! Your message has been sent.");
    setForm({ name: "", email: "", phone: "", subject: "", message: "" });
  };

  const details = [
    {
      label: "Call Us",
      lines: ["+91 98765 43210"],
      note: "Mon - Sat: 9:00 AM - 8:00 PM",
      icon: Phone,
      href: "tel:+919876543210",
    },
    {
      label: "Email Us",
      lines: ["info@fashionhub.com"],
      note: "We reply within 24 hours",
      icon: Mail,
      href: "mailto:info@fashionhub.com",
    },
    {
      label: "Visit Us",
      lines: ["78/3 Cherry Street,", "Tiruppur - 641601"],
      note: "",
      icon: MapPin,
      href: "https://maps.google.com/?q=Tiruppur",
    },
  ];

  return (
    <main className="overflow-hidden bg-[var(--brand-background)]">
      <section className="relative isolate min-h-[250px] overflow-hidden border-b border-[var(--brand-gold)]/35 sm:min-h-[300px] lg:min-h-[330px]">
        <img
          src={heroImage}
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-[center_28%]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#fffaf0]/95 via-[#fffaf0]/80 to-[#fffaf0]/10" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_82%_38%,rgba(212,160,23,0.12),transparent_22%)]" />

        <PageContainer className="relative z-10 flex min-h-[250px] items-center sm:min-h-[300px] lg:min-h-[330px]">
          <div className="w-full max-w-[690px] text-center sm:w-[58%]">
            <div className="mx-auto mb-3 flex max-w-44 items-center gap-3 text-[var(--brand-gold)]">
              <span className="h-px flex-1 bg-[var(--brand-gold)]" />
              <Crown size={22} fill="currentColor" />
              <span className="h-px flex-1 bg-[var(--brand-gold)]" />
            </div>
            <p className="font-serif text-2xl italic text-[var(--brand-primary)] sm:text-3xl">
              Get in Touch
            </p>
            <h1 className="mt-1 font-serif text-4xl font-bold leading-none text-[var(--brand-primary-dark)] sm:text-5xl lg:text-6xl">
              Contact Us
            </h1>
            <p className="mt-3 font-serif text-lg italic text-[var(--brand-primary-dark)] sm:text-xl">
              We&apos;d love to hear from you!
            </p>
            <div className="mt-5 inline-flex items-center rounded-full border border-[var(--brand-gold)]/50 bg-white/80 px-5 py-2 text-xs font-semibold text-[var(--brand-primary)] shadow-sm backdrop-blur">
              <Sparkles size={14} className="mr-2 text-[var(--brand-gold)]" />
              Reach out for any queries, support or feedback
            </div>
            <nav aria-label="Breadcrumb" className="mt-4 flex justify-center gap-2 text-xs font-semibold text-[var(--brand-muted)]">
              <Link to="/" className="hover:text-[var(--brand-primary)]">Home</Link>
              <span>/</span>
              <span className="text-[var(--brand-primary)]">Contact Us</span>
            </nav>
          </div>
        </PageContainer>

        <div
          aria-hidden="true"
          className="absolute bottom-0 left-0 h-8 w-full bg-[var(--brand-gold)]/25 [clip-path:polygon(0_70%,30%_30%,58%_60%,100%_0,100%_100%,0_100%)]"
        />
      </section>

      <section className="py-8 sm:py-10 lg:py-12">
        <PageContainer>
          <div className="grid gap-6 lg:grid-cols-[0.82fr_1.18fr] lg:gap-7">
            <aside className="relative rounded-[22px] border border-[var(--brand-gold)]/80 bg-white px-5 py-7 shadow-[0_10px_30px_rgba(74,15,53,0.08)] sm:px-7">
              <div className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-6 py-2.5 text-center font-serif text-lg font-bold text-white shadow-[0_8px_18px_rgba(74,15,53,0.18)] sm:text-xl">
                Our Contact Details
              </div>

              <div className="mt-4 space-y-3">
                {details.map(({ label, lines, note, icon: Icon, href }) => (
                  <a
                    key={label}
                    href={href}
                    target={href.startsWith("http") ? "_blank" : undefined}
                    rel={href.startsWith("http") ? "noreferrer" : undefined}
                    className="group flex items-center gap-4 rounded-[16px] border border-[var(--brand-gold)]/65 bg-[var(--brand-background)] px-4 py-3 transition hover:-translate-y-0.5 hover:border-[var(--brand-gold)] hover:shadow-md"
                  >
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-[var(--brand-gold)] bg-gradient-to-br from-[var(--brand-primary)] to-[var(--brand-primary-dark)] text-white shadow-[0_6px_16px_rgba(74,15,53,0.18)]">
                      <Icon size={23} fill={label === "Call Us" ? "currentColor" : "none"} />
                    </span>
                    <span className="min-w-0">
                      <strong className="block text-sm font-black text-[var(--brand-text)] sm:text-base">
                        {label}
                      </strong>
                      {lines.map((line) => (
                        <span key={line} className="block text-sm font-bold text-[var(--brand-primary)]">
                          {line}
                        </span>
                      ))}
                      {note && <span className="block text-xs text-[var(--brand-muted)]">{note}</span>}
                    </span>
                  </a>
                ))}

                <div className="rounded-[16px] border border-[var(--brand-gold)]/65 bg-[var(--brand-background)] px-4 py-4">
                  <div className="mb-3 flex items-center gap-3">
                    <Clock3 size={18} className="text-[var(--brand-primary)]" />
                    <strong className="text-sm text-[var(--brand-text)]">Follow Us</strong>
                  </div>
                  <div className="flex gap-2.5">
                    {[
                      [FaFacebookF, "Facebook", "https://www.facebook.com/"],
                      [FaInstagram, "Instagram", "https://www.instagram.com/"],
                      [FaYoutube, "YouTube", "https://www.youtube.com/"],
                      [FaPinterestP, "Pinterest", "https://www.pinterest.com/"],
                    ].map(([Icon, label, href]) => (
                      <a
                        key={label}
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={label}
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--brand-gold)]/50 bg-[var(--brand-primary)] text-white transition hover:-translate-y-1 hover:bg-[var(--brand-gold)] hover:text-[var(--brand-primary-dark)]"
                      >
                        <Icon size={16} />
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </aside>

            <section className="relative rounded-[22px] border border-[var(--brand-gold)]/80 bg-white px-5 py-7 shadow-[0_10px_30px_rgba(74,15,53,0.08)] sm:px-7">
              <div className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-7 py-2.5 text-center font-serif text-lg font-bold text-white shadow-[0_8px_18px_rgba(74,15,53,0.18)] sm:text-xl">
                Send Us a Message
              </div>

              <form onSubmit={submitMessage} className="mt-4 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex min-h-12 items-center gap-3 rounded-xl border border-[var(--brand-gold)]/55 bg-white px-4 shadow-[0_3px_10px_rgba(74,15,53,0.04)]">
                    <UserRound size={17} className="shrink-0 text-[var(--brand-primary)]" />
                    <input
                      name="name"
                      value={form.name}
                      onChange={updateField}
                      placeholder="Your Name *"
                      required
                      className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[var(--brand-muted)]"
                    />
                  </label>
                  <label className="flex min-h-12 items-center gap-3 rounded-xl border border-[var(--brand-gold)]/55 bg-white px-4 shadow-[0_3px_10px_rgba(74,15,53,0.04)]">
                    <Mail size={17} className="shrink-0 text-[var(--brand-primary)]" />
                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={updateField}
                      placeholder="Your Email *"
                      required
                      className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[var(--brand-muted)]"
                    />
                  </label>
                </div>

                <label className="flex min-h-12 items-center gap-3 rounded-xl border border-[var(--brand-gold)]/55 bg-white px-4 shadow-[0_3px_10px_rgba(74,15,53,0.04)]">
                  <Phone size={17} className="shrink-0 text-[var(--brand-primary)]" />
                  <input
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={updateField}
                    placeholder="Phone Number"
                    className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[var(--brand-muted)]"
                  />
                </label>

                <label className="relative flex min-h-12 items-center gap-3 rounded-xl border border-[var(--brand-gold)]/55 bg-white px-4 shadow-[0_3px_10px_rgba(74,15,53,0.04)]">
                  <Sparkles size={17} className="shrink-0 text-[var(--brand-primary)]" />
                  <select
                    name="subject"
                    value={form.subject}
                    onChange={updateField}
                    className="min-w-0 flex-1 appearance-none bg-transparent text-sm text-[var(--brand-muted)] outline-none"
                  >
                    <option value="">Select Subject</option>
                    <option value="order">Order Enquiry</option>
                    <option value="product">Product Information</option>
                    <option value="delivery">Delivery Support</option>
                    <option value="return">Returns & Exchange</option>
                    <option value="feedback">Feedback</option>
                  </select>
                  <ChevronDown size={16} className="pointer-events-none text-[var(--brand-primary)]" />
                </label>

                <label className="flex items-start gap-3 rounded-xl border border-[var(--brand-gold)]/55 bg-white px-4 py-3 shadow-[0_3px_10px_rgba(74,15,53,0.04)]">
                  <MessageSquare size={17} className="mt-1 shrink-0 text-[var(--brand-primary)]" />
                  <textarea
                    name="message"
                    value={form.message}
                    onChange={updateField}
                    placeholder="Your Message *"
                    required
                    rows={5}
                    className="min-h-28 w-full resize-y bg-transparent text-sm outline-none placeholder:text-[var(--brand-muted)]"
                  />
                </label>

                <div className="flex justify-center pt-2">
                  <button
                    type="submit"
                    className="inline-flex min-h-12 items-center gap-3 rounded-full bg-gradient-to-r from-[var(--brand-primary)] to-[var(--brand-primary-dark)] px-8 py-3 text-sm font-bold text-white shadow-[0_10px_24px_rgba(74,15,53,0.22)] transition hover:-translate-y-0.5 hover:shadow-[0_13px_28px_rgba(74,15,53,0.28)]"
                  >
                    <Send size={18} />
                    Send Message
                  </button>
                </div>
              </form>
            </section>
          </div>
        </PageContainer>
      </section>

      <section className="pb-8 sm:pb-10">
        <PageContainer>
          <div className="relative overflow-hidden rounded-[22px] border border-[var(--brand-gold)]/80 bg-white shadow-[0_10px_30px_rgba(74,15,53,0.08)]">
            <div className="absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-7 py-2.5 text-center font-serif text-base font-bold text-white shadow-[0_8px_18px_rgba(74,15,53,0.18)] sm:text-lg">
              Find Us Easily
            </div>

            <div className="grid min-h-[110px] grid-cols-[0.9fr_1.1fr] sm:grid-cols-[1fr_1.1fr] lg:min-h-[110px] lg:grid-cols-[1.15fr_1fr_0.72fr]">
              <div className="relative min-h-[110px] overflow-hidden border-r border-[var(--brand-gold)]/40">
                <iframe
                  title="Fashion Hub and Dress Studio location"
                  src="https://www.openstreetmap.org/export/embed.html?bbox=77.3300%2C11.0800%2C77.3600%2C11.1200&amp;layer=mapnik&amp;marker=11.1085%2C77.3411"
                  className="absolute inset-0 h-full w-full border-0"
                  loading="lazy"
                />
              </div>

              <div className="flex min-h-[110px] flex-col justify-center border-r border-[var(--brand-gold)]/40 px-3 py-2 sm:px-4">
                  <h3 className="text-[11px] font-black leading-tight text-[var(--brand-primary-dark)] sm:text-xs">
                    Fashion Hub &amp; Dress Studio
                  </h3>
                  <p className="mt-1 text-[10px] leading-[1.35] text-[var(--brand-text)] sm:text-[11px]">
                    78/3 Cherry Street,
                    <br />
                    Tiruppur - 641601
                  </p>
                  <p className="mt-1 hidden text-[10px] leading-tight text-[var(--brand-muted)] sm:block">
                    Visit our store and explore latest fashion collections.
                  </p>
                  <a
                    href="https://maps.google.com/?q=Fashion+Hub+Dress+Studio+Tiruppur"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1.5 inline-flex w-fit items-center gap-1 rounded-full bg-[var(--brand-primary)] px-2 py-1 text-[9px] font-bold text-white transition hover:bg-[var(--brand-primary-dark)] sm:text-[10px]"
                  >
                    <Navigation size={10} />
                    Get Directions
                  </a>
              </div>

              <div className="relative hidden min-h-[110px] overflow-hidden lg:block">
                <img
                  src={locationImage}
                  alt="Fashion dress displayed at the studio"
                  className="h-full w-full object-cover object-[center_30%]"
                  loading="lazy"
                />
              </div>
            </div>
          </div>
        </PageContainer>
      </section>

      <section className="pb-10 sm:pb-12">
        <PageContainer>
          <div className="relative rounded-[18px] border border-[var(--brand-gold)]/80 bg-[var(--brand-background)] px-3 pb-3 pt-5 shadow-[0_10px_30px_rgba(74,15,53,0.08)] sm:px-5 sm:pb-3 sm:pt-5">
            <div className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-7 py-2.5 text-center font-serif text-base font-bold text-white shadow-[0_8px_18px_rgba(74,15,53,0.18)] sm:text-lg">
              Frequently Asked Questions
            </div>

            <div className="grid items-center gap-3 sm:grid-cols-[0.25fr_0.75fr]">
              <div aria-hidden="true" className="hidden items-center justify-center sm:flex">
                <span className="relative flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-[var(--brand-gold-light)] shadow-md">
                  <MessageSquare size={25} fill="currentColor" />
                  <span className="absolute -bottom-2 -right-2 flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--brand-gold)] bg-[var(--brand-gold-light)] text-[var(--brand-primary-dark)] shadow">
                    <span className="text-xl font-black leading-none">?</span>
                  </span>
                </span>
              </div>

            <div className="space-y-1">
              {[
                {
                  question: "What are your store timings?",
                  answer:
                    "Our store is open from Monday to Saturday, 9:00 AM to 8:00 PM.",
                },
                {
                  question: "Do you offer home delivery?",
                  answer:
                    "Yes, we offer home delivery across Tiruppur and nearby locations. Delivery availability and charges may vary by address.",
                },
                {
                  question: "Can I return or exchange the product?",
                  answer:
                  "Unused products with original tags and packaging may be exchanged within 7 days of purchase.",
                },
              ].map((item, index) => {
                const isOpen = openFaq === index;

                return (
                  <div
                    key={item.question}
                    className="overflow-hidden rounded-full border border-[var(--brand-gold)]/25 bg-white"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : index)}
                      aria-expanded={isOpen}
                      className="flex min-h-6 w-full items-center justify-between gap-3 px-3 py-1 text-left text-[10px] font-bold leading-tight text-[var(--brand-primary-dark)] sm:text-[11px]"
                    >
                      {item.question}
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[var(--brand-primary)]">
                        {isOpen ? <Minus size={13} /> : <Plus size={13} />}
                      </span>
                    </button>
                    {isOpen && (
                      <p className="border-t border-[var(--brand-gold)]/20 px-3 py-2 text-xs leading-5 text-[var(--brand-muted)]">
                        {item.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
            </div>
          </div>
        </PageContainer>
      </section>
    </main>
  );
};

export default ContactPage;
