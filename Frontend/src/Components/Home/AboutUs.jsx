import React from "react";
import { ArrowRight, Gem, Heart, Shirt, Star } from "lucide-react";
import PageContainer from "../CommenComponents/PageContainer";

const studioValues = [
  { label: "Premium Quality", icon: Gem },
  { label: "Trendy Designs", icon: Shirt },
  { label: "Made with Care", icon: Heart },
  { label: "Customer First", icon: Star },
];

const AboutUs = () => (
  <section className="relative overflow-hidden border-y border-[var(--brand-gold)]/40 bg-gradient-to-br from-white via-[var(--brand-background)] to-[#F8EEDC] py-10 sm:py-14">
    <div className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-[var(--brand-gold)]/10 blur-3xl" />
    <PageContainer className="relative">
      <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="relative mx-auto w-full max-w-sm lg:col-span-4 lg:max-w-none">
          <div className="absolute -inset-2 rounded-[48%_48%_20px_20px] border-2 border-[var(--brand-gold)]/70" />
          <div className="relative aspect-[4/4.5] overflow-hidden rounded-[48%_48%_20px_20px] bg-[var(--brand-primary-dark)] shadow-[0_20px_45px_rgba(74,15,53,0.2)]">
            <img
              src="https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=900&q=85"
              alt="Elegant evening gown from Fashion Hub & Dress Studio"
              loading="lazy"
              className="h-full w-full object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[var(--brand-primary-dark)]/45 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 rounded-full border border-white/50 bg-white/90 px-4 py-2 text-xs font-bold tracking-wide text-[var(--brand-primary-dark)] shadow-lg backdrop-blur">
              Style made personal
            </div>
          </div>
        </div>

        <div className="text-center lg:col-span-5 lg:text-left">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--brand-gold-dark)]">
            Our story
          </p>
          <h2 className="mt-2 font-serif text-3xl font-bold leading-tight text-[var(--brand-primary-dark)] sm:text-4xl">
            About <span className="italic text-[var(--brand-primary)]">Us</span>
          </h2>
          <div className="mx-auto mt-3 h-1 w-16 rounded-full bg-[var(--brand-gold)] lg:mx-0" />
          <p className="mt-5 text-sm leading-7 text-[var(--brand-text)] sm:text-base">
            Fashion Hub &amp; Dress Studio is your destination for expressive,
            elegant fashion. We bring together thoughtfully chosen styles,
            beautiful details, and quality you can feel—so you can celebrate
            every moment in a look that feels like you.
          </p>
          <button
            type="button"
            onClick={() =>
              document.getElementById("about-values")?.scrollIntoView({
                behavior: "smooth",
                block: "center",
              })
            }
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--brand-gold-dark)] bg-gradient-to-r from-[var(--brand-gold-light)] to-[var(--brand-gold)] px-5 py-2.5 text-sm font-bold text-[var(--brand-primary-dark)] shadow-[0_6px_18px_rgba(212,160,23,0.22)] transition hover:-translate-y-0.5 hover:shadow-[0_9px_22px_rgba(212,160,23,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2"
          >
            Discover Our Values
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>

        <div
          id="about-values"
          className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-3 lg:grid-cols-1 lg:gap-5 lg:border-l lg:border-[var(--brand-gold)]/60 lg:pl-7"
        >
          {studioValues.map(({ label, icon: Icon }) => (
            <div key={label} className="flex items-center gap-3 rounded-2xl border border-[var(--brand-gold)]/30 bg-white/75 p-3 shadow-sm sm:gap-4 sm:p-4 lg:border-transparent lg:bg-transparent lg:p-0 lg:shadow-none">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--brand-gold)] text-[var(--brand-gold-dark)] sm:h-12 sm:w-12">
                <Icon size={20} strokeWidth={1.7} aria-hidden="true" />
              </span>
              <span className="text-xs font-bold leading-5 text-[var(--brand-primary-dark)] sm:text-sm">
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </PageContainer>
  </section>
);

export default AboutUs;
