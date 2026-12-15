import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Gem,
  Heart,
  Shirt,
  Truck,
  Check,
  Crown,
} from "lucide-react";
import { FaInstagram, FaLinkedinIn } from "react-icons/fa";
import PageContainer from "../CommenComponents/PageContainer";

const storyImage =
  "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=1100&q=88";

const valueImage =
  "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1100&q=88";

const team = [
  {
    name: "Arjun Mehta",
    role: "Founder & CEO",
    image:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=500&q=85",
  },
  {
    name: "Priya Shah",
    role: "Creative Head",
    image:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=500&q=85",
  },
  {
    name: "Nisha Rao",
    role: "Design Head",
    image:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=500&q=85",
  },
  {
    name: "Rahul Verma",
    role: "Operations Head",
    image:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=500&q=85",
  },
];

const reasons = [
  { title: "Premium Quality", text: "Only the finest for you", icon: Gem },
  { title: "Trendy Designs", text: "Stay stylish always", icon: Shirt },
  { title: "Elegant Style", text: "For every occasion", icon: Heart },
  { title: "Fast Delivery", text: "Right to your doorstep", icon: Truck },
];

const AboutPage = () => (
  <main className="overflow-hidden bg-[var(--brand-background)]">
    <section className="relative isolate min-h-[260px] overflow-hidden border-b border-[var(--brand-gold)]/40 sm:min-h-[320px] lg:min-h-[360px]">
      <div className="absolute inset-0">
        <img
          src="https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&w=1800&q=88"
          alt=""
          className="h-full w-full object-cover object-[center_35%]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/95 to-white/15" />
      </div>

      <div
        aria-hidden="true"
        className="absolute bottom-0 left-0 h-20 w-full bg-[var(--brand-primary-dark)] [clip-path:polygon(0_75%,22%_100%,100%_20%,100%_100%,0_100%)]"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-0 right-0 h-10 w-[65%] bg-[var(--brand-gold)] [clip-path:polygon(0_80%,100%_100%,100%_100%,0_100%)]"
      />

      <PageContainer className="relative z-10 flex min-h-[260px] items-center sm:min-h-[320px] lg:min-h-[360px]">
        <div className="w-full max-w-[780px] text-center sm:w-[58%]">
          <div className="mx-auto mb-4 flex w-44 items-center gap-3 text-[var(--brand-gold)]">
            <span className="h-px flex-1 bg-[var(--brand-gold)]" />
            <Crown size={22} fill="currentColor" />
            <span className="h-px flex-1 bg-[var(--brand-gold)]" />
          </div>
          <p className="font-serif text-3xl italic text-[var(--brand-primary)] sm:text-4xl">
            About Us
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold leading-tight text-[var(--brand-primary-dark)] sm:text-5xl">
            Fashion Hub &amp; Dress Studio
          </h1>
          <p className="mt-4 text-base font-semibold text-[var(--brand-primary-dark)] sm:text-xl">
            Where Fashion Meets Elegance
          </p>
          <nav
            aria-label="Breadcrumb"
            className="mt-5 flex justify-center gap-2 text-xs font-semibold text-[var(--brand-muted)]"
          >
            <Link to="/" className="hover:text-[var(--brand-primary)]">
              Home
            </Link>
            <span>/</span>
            <span className="text-[var(--brand-primary)]">About Us</span>
          </nav>
        </div>
      </PageContainer>
    </section>

    <section className="py-10 sm:py-14">
      <PageContainer>
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
          <div className="relative mx-auto w-full max-w-[620px]">
            <div
              aria-hidden="true"
              className="absolute -left-5 -top-5 h-full w-full rounded-[44%_44%_30px_30px] border-2 border-[var(--brand-gold)]"
            />
            <div className="relative aspect-[16/10] overflow-hidden rounded-[44%_44%_30px_30px] shadow-[0_18px_40px_rgba(74,15,53,0.14)]">
              <img
                src={storyImage}
                alt="A refined gown at Fashion Hub & Dress Studio"
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </div>
          </div>

          <div className="relative text-center lg:text-left">
            <Crown
              size={24}
              fill="currentColor"
              className="mx-auto mb-2 text-[var(--brand-gold)] lg:mx-0"
            />
            <h2 className="font-serif text-4xl font-bold text-[var(--brand-primary-dark)] sm:text-5xl">
              Our Story
            </h2>
            <div className="mx-auto mt-3 h-px w-20 bg-[var(--brand-gold)] lg:mx-0" />
            <p className="mt-5 max-w-xl text-sm leading-7 text-[var(--brand-text)] sm:text-base">
              Fashion Hub &amp; Dress Studio was born from a passion for fashion
              and a dream to bring the finest styles to you. We believe every
              outfit tells a story, and we are here to help you express your
              unique style with elegance and grace.
            </p>
            <p className="mt-3 max-w-xl text-sm leading-7 text-[var(--brand-text)] sm:text-base">
              From timeless classics to contemporary favourites, our collection
              is curated with love, quality, and attention to every detail.
            </p>
            <Link
              to="/explore"
              className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--brand-gold)] bg-gradient-to-r from-[var(--brand-gold-light)] to-[var(--brand-gold)] px-6 py-3 text-sm font-bold text-[var(--brand-primary-dark)] shadow-[0_8px_20px_rgba(212,160,23,0.2)] transition hover:-translate-y-0.5"
            >
              Explore Collection
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </PageContainer>
    </section>

    <section className="bg-white py-12 sm:py-16">
      <PageContainer>
        <div className="mb-8 flex items-center justify-center gap-4 text-center">
          <span className="h-px w-12 bg-[var(--brand-gold)] sm:w-20" />
          <div>
            <Crown size={20} fill="currentColor" className="mx-auto mb-1 text-[var(--brand-gold)]" />
            <h2 className="font-serif text-3xl font-bold text-[var(--brand-primary-dark)] sm:text-4xl">
              Why Choose Us
            </h2>
          </div>
          <span className="h-px w-12 bg-[var(--brand-gold)] sm:w-20" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {reasons.map(({ title, text, icon: Icon }) => (
            <article
              key={title}
              className="group relative rounded-[28px] border border-[var(--brand-gold)]/65 bg-[var(--brand-background)] px-5 py-7 text-center shadow-[0_10px_28px_rgba(74,15,53,0.08)] transition hover:-translate-y-1"
            >
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-[var(--brand-gold)] bg-gradient-to-br from-[var(--brand-primary)] to-[var(--brand-primary-dark)] text-[var(--brand-gold-light)] shadow-[0_8px_20px_rgba(74,15,53,0.18)]">
                <Icon size={28} strokeWidth={1.7} />
              </span>
              <h3 className="mt-4 font-serif text-xl font-bold text-[var(--brand-primary-dark)]">
                {title}
              </h3>
              <p className="mt-1 text-sm text-[var(--brand-muted)]">{text}</p>
              <span className="absolute bottom-0 left-1/2 h-1 w-12 -translate-x-1/2 rounded-t-full bg-[var(--brand-gold)]" />
            </article>
          ))}
        </div>
      </PageContainer>
    </section>

    <section className="py-12 sm:py-16">
      <PageContainer>
        <div className="grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="text-center lg:text-left">
            <div className="mb-2 flex items-center justify-center gap-3 text-[var(--brand-gold)] lg:justify-start">
              <Crown size={22} fill="currentColor" />
              <span className="h-px w-16 bg-[var(--brand-gold)]" />
            </div>
            <h2 className="font-serif text-4xl font-bold text-[var(--brand-primary-dark)]">
              Our Values
            </h2>
            <p className="mt-5 max-w-lg text-sm leading-7 text-[var(--brand-text)] sm:text-base">
              At Fashion Hub, we are committed to quality, style, and customer
              satisfaction. Our values guide us to deliver the best fashion
              experience for every customer.
            </p>
            <ul className="mt-5 space-y-3 text-left">
              {["Quality First", "Customer Happiness", "Fashion for Everyone"].map((value) => (
                <li key={value} className="flex items-center gap-3 text-sm font-semibold text-[var(--brand-primary-dark)] sm:text-base">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--brand-gold)] text-white">
                    <Check size={15} strokeWidth={3} />
                  </span>
                  {value}
                </li>
              ))}
            </ul>
            <Link
              to="/explore"
              className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-full bg-gradient-to-r from-[var(--brand-primary)] to-[var(--brand-primary-dark)] px-6 py-3 text-sm font-bold text-white shadow-[0_8px_20px_rgba(74,15,53,0.2)]"
            >
              Shop Now
              <ArrowRight size={16} />
            </Link>
          </div>

          <div className="relative">
            <div
              aria-hidden="true"
              className="absolute -right-5 -top-5 h-full w-full rounded-[38%_38%_24px_24px] border-2 border-[var(--brand-gold)]"
            />
            <div className="relative aspect-[16/10] overflow-hidden rounded-[38%_38%_24px_24px] shadow-[0_18px_40px_rgba(74,15,53,0.14)]">
              <img
                src={valueImage}
                alt="Fashion racks inside the studio"
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </PageContainer>
    </section>

    <section className="border-t border-[var(--brand-gold)]/25 bg-white py-12 sm:py-14">
      <PageContainer>
        <div className="text-center">
          <Crown size={22} fill="currentColor" className="mx-auto mb-2 text-[var(--brand-gold)]" />
          <h2 className="font-serif text-4xl font-bold text-[var(--brand-primary-dark)]">
            Our Team
          </h2>
          <p className="mt-2 text-sm text-[var(--brand-muted)]">
            A passionate team dedicated to bringing style and elegance to your wardrobe.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-4 lg:gap-8">
          {team.map((member) => (
            <article key={member.name} className="group text-center">
              <div className="relative mx-auto aspect-square max-w-44 overflow-hidden rounded-full border-2 border-[var(--brand-gold)] p-1.5 shadow-[0_10px_28px_rgba(74,15,53,0.12)]">
                <img
                  src={member.image}
                  alt={member.name}
                  className="h-full w-full rounded-full object-cover transition duration-500 group-hover:scale-105"
                  loading="lazy"
                />
              </div>
              <h3 className="mt-4 text-sm font-bold text-[var(--brand-primary-dark)] sm:text-base">
                {member.name}
              </h3>
              <p className="mt-1 text-xs text-[var(--brand-muted)] sm:text-sm">
                {member.role}
              </p>
              <div className="mt-3 flex justify-center gap-2 opacity-0 transition group-hover:opacity-100">
                <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--brand-gold)] text-[var(--brand-primary)]">
                  <FaInstagram size={12} />
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--brand-gold)] text-[var(--brand-primary)]">
                  <FaLinkedinIn size={12} />
                </span>
              </div>
            </article>
          ))}
        </div>
      </PageContainer>
    </section>

    <section className="relative overflow-hidden border-t border-[var(--brand-gold)]/50 bg-[var(--brand-primary-dark)] py-7 text-center">
      <div className="absolute inset-0 opacity-10 [background-image:radial-gradient(circle_at_center,var(--brand-gold)_1px,transparent_1px)] [background-size:18px_18px]" />
      <p className="relative font-serif text-2xl italic text-[var(--brand-gold-light)] sm:text-3xl">
        Thank you for being part of our journey!
      </p>
    </section>
  </main>
);

export default AboutPage;
