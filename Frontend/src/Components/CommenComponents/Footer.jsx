
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api";
import {
  FaFacebookF,
  FaInstagram,
  FaWhatsapp,
  FaPinterestP,
  FaYoutube,
} from "react-icons/fa";
import {
  ArrowRight,
  Mail,
  Phone,
  MapPin,
  Shirt,
  Scissors,
  Sparkles,
  Truck,
  ChevronRight,
} from "lucide-react";
import PageContainer from "./PageContainer";

const Footer = () => {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [collections, setCollections] = useState([]);
  const [showAllCollections, setShowAllCollections] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const loadCollections = async () => {
      try {
        const [categoriesResponse, productsResponse] = await Promise.all([
          api.get("/categories", { signal: controller.signal }),
          api.get("/products/public", { signal: controller.signal }),
        ]);

        if (!Array.isArray(categoriesResponse.data) || !Array.isArray(productsResponse.data?.products)) {
          throw new TypeError("The category or product response was invalid.");
        }

        const productCategories = new Set(
          productsResponse.data.products
            .map((product) => String(product.category || "").trim().toLowerCase())
            .filter(Boolean),
        );

        const categoryNames = categoriesResponse.data
          .filter((category) => String(category.status || "Active").toLowerCase() === "active")
          .map((category) => String(category.name || category.cname || "").trim())
          .filter((name, index, names) =>
            name &&
            productCategories.has(name.toLowerCase()) &&
            names.findIndex((item) => item.toLowerCase() === name.toLowerCase()) === index,
          );

        setCollections(categoryNames.map((name) => ({
          label: name,
          to: `/explore?category=${encodeURIComponent(name)}`,
        })));
      } catch (requestError) {
        if (controller.signal.aborted) return;
        console.error("Could not load footer categories:", requestError);
        setCollections([]);
      }
    };

    void loadCollections();
    return () => controller.abort();
  }, []);

  const handleSubscribe = (event) => {
    event.preventDefault();
    if (!email.trim()) return;

    // Connect your newsletter API here.
    setSubscribed(true);
    setEmail("");
  };

  const links = [
    { label: "Home", to: "/" },
    { label: "About Us", to: "/about" },
    { label: "Explore", to: "/explore" },
    { label: "New Arrivals", to: "/explore" },
    { label: "Contact Us", to: "/contactus" },
  ];

  const socialLinks = [
    {
      label: "Facebook",
      href: "https://www.facebook.com/",
      icon: <FaFacebookF />,
    },
    {
      label: "Instagram",
      href: "https://www.instagram.com/",
      icon: <FaInstagram />,
    },
    {
      label: "WhatsApp",
      href: "https://wa.me/919876543210",
      icon: <FaWhatsapp />,
    },
    {
      label: "Pinterest",
      href: "https://www.pinterest.com/",
      icon: <FaPinterestP />,
    },
    {
      label: "YouTube",
      href: "https://www.youtube.com/",
      icon: <FaYoutube />,
    },
  ];

  const columnHeading =
    "font-serif text-lg font-semibold text-[var(--brand-gold-light)]";

  const accentDivider =
    "relative mb-6 mt-4 h-px w-12 bg-[var(--brand-gold)]";

  const footerLink =
    "group flex items-center gap-2.5 text-[14px] text-[var(--brand-surface)] transition-all duration-300 hover:translate-x-1 hover:text-[var(--brand-gold-light)]";

  return (
    <footer className="relative isolate overflow-hidden border-t border-[var(--brand-gold)]/40 bg-gradient-to-br from-[var(--brand-primary-dark)] via-[#3A0B2A] to-[#26101F] text-[var(--brand-surface)]">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[var(--brand-gold-dark)] via-[var(--brand-gold-light)] to-[var(--brand-gold-dark)]" />

      {/* Subtle background decoration */}
      <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full border border-[var(--brand-gold)]/10" />
      <div className="pointer-events-none absolute -right-32 bottom-0 h-96 w-96 rounded-full border border-[var(--brand-gold)]/10" />
      <div className="pointer-events-none absolute right-[18%] top-16 h-44 w-44 rounded-full bg-[var(--brand-accent)]/10 blur-3xl" />

      <PageContainer>

        {/* Main footer columns */}
        <div className="grid grid-cols-1 gap-x-8 gap-y-10 py-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-x-7 lg:py-14">

          {/* Brand */}
          <div className="lg:col-span-3">

            <Link to="/" className="inline-flex items-center">
              <img
                src="/Images/logo.png"
                alt="Fashion Hub & Dress Studio"
                className="h-24 w-60 object-contain object-left"
              />
            </Link>

            <p className="mt-5 max-w-sm text-sm leading-7 text-[var(--brand-surface)]">
              Discover stylish clothing for everyday moments and special
              occasions, with fresh looks to make your wardrobe your own.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={social.label}
                  title={social.label}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--brand-gold)]/55 text-[var(--brand-gold-light)] transition-all duration-300 hover:-translate-y-1 hover:border-[var(--brand-gold-light)] hover:bg-[var(--brand-gold-light)] hover:text-[var(--brand-primary-dark)]"
                >
                  {social.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Quick links */}
          <div className="lg:col-span-2">

            <h3 className={columnHeading}>Quick Links</h3>
            <div className={accentDivider} />

            <ul className="space-y-4">
              {links.map((link) => (
                <li key={link.label}>
                  <Link to={link.to} className={footerLink}>
                    <ChevronRight
                      size={15}
                      className="shrink-0 text-[var(--brand-gold)]"
                    />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Collections */}
          <div className="lg:col-span-2">

            <h3 className={columnHeading}>Our Collections</h3>
            <div className={accentDivider} />

            <ul className="space-y-4">
              {(showAllCollections ? collections : collections.slice(0, 5)).map((collection) => (
                <li key={collection.label}>
                  <Link to={collection.to} className={footerLink}>
                    <ChevronRight
                      size={15}
                      className="shrink-0 text-[var(--brand-gold)]"
                    />
                    {collection.label}
                  </Link>
                </li>
              ))}
            </ul>
            {collections.length > 5 && (
              <button
                type="button"
                onClick={() => setShowAllCollections((current) => !current)}
                className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[var(--brand-gold-light)] transition hover:text-[var(--brand-gold)]"
              >
                {showAllCollections ? "Show Less" : "Show More"}
                <ChevronRight
                  size={14}
                  className={`transition-transform ${showAllCollections ? "-rotate-90" : "rotate-90"}`}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>

          {/* Contact */}
          <div className="lg:col-span-2">

            <h3 className={columnHeading}>Contact Us</h3>
            <div className={accentDivider} />

            <div className="space-y-5">

              <a
                href="tel:+919876543210"
                className="group flex items-start gap-3 text-sm leading-6 text-[var(--brand-surface)] transition hover:text-[var(--brand-gold-light)]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--brand-gold)]/50 text-[var(--brand-gold-light)]">
                  <Phone size={16} />
                </span>
                <span className="break-words pt-1">
                  +91 98765 43210
                </span>
              </a>

              <a
                href="mailto:support@mystore.com"
                className="group flex items-start gap-3 text-sm leading-6 text-[var(--brand-surface)] transition hover:text-[var(--brand-gold-light)]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--brand-gold)]/50 text-[var(--brand-gold-light)]">
                  <Mail size={16} />
                </span>
                <span className="break-all pt-1">
                  support@mystore.com
                </span>
              </a>

              <div className="flex items-start gap-3 text-sm leading-6 text-[var(--brand-surface)]">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--brand-gold)]/50 text-[var(--brand-gold-light)]">
                  <MapPin size={16} />
                </span>
                <span className="pt-1">
                  Chennai, Tamil Nadu,
                  <br />
                  India
                </span>
              </div>

            </div>
          </div>

          {/* Newsletter */}
          <div className="rounded-[24px] border border-[var(--brand-gold)]/25 bg-[var(--brand-surface)]/[0.055] p-5 shadow-[0_16px_40px_rgba(38,16,31,0.25)] backdrop-blur-sm sm:col-span-2 lg:col-span-3 lg:p-6">

            <h3 className={columnHeading}>
              Join Our Style Circle
            </h3>
            <div className={accentDivider} />

            <p className="text-sm leading-7 text-[var(--brand-surface)]">
              Get the latest styles, new arrivals, and outfit inspiration
              delivered to your inbox.
            </p>

            <form
              onSubmit={handleSubscribe}
              className="mt-5 flex flex-col gap-2 rounded-2xl border border-[var(--brand-gold)]/35 bg-[#25101F]/70 p-2 sm:flex-row lg:flex-col xl:flex-row"
            >
              <label
                htmlFor="footer-subscription-email"
                className="sr-only"
              >
                Email address
              </label>

              <span className="flex shrink-0 items-center pl-3 text-[var(--brand-gold-light)]">
                <Mail size={19} />
              </span>

              <input
                id="footer-subscription-email"
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setSubscribed(false);
                }}
                placeholder="Your email address"
                required
                className="min-w-0 flex-1 bg-transparent px-3 py-3 text-xs text-[var(--brand-surface)] outline-none placeholder:text-[var(--brand-surface)]"
              />

              <button
                type="submit"
                aria-label="Subscribe to newsletter"
                className="flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--brand-gold)] px-4 py-3 text-xs font-bold text-[var(--brand-primary-dark)] shadow-[0_8px_20px_rgba(212,160,23,0.18)] transition hover:-translate-y-0.5 hover:bg-[var(--brand-gold-light)]"
              >
                <span>Subscribe</span>
                <ArrowRight size={15} />
              </button>
            </form>

            {subscribed && (
              <p role="status" className="mt-3 text-xs text-[var(--brand-surface)]">
                Thank you for subscribing!
              </p>
            )}

            {/* Newsletter benefits */}
            <div className="mt-7 grid grid-cols-2 gap-y-5">

              <div className="flex items-center gap-2 text-xs text-[var(--brand-surface)]">
                <Shirt size={18} className="text-[var(--brand-gold-light)]" />
                <span>Style Inspiration</span>
              </div>

              <div className="flex items-center gap-2 text-xs text-[var(--brand-surface)]">
                <Sparkles size={18} className="text-[var(--brand-gold-light)]" />
                <span>New Arrivals</span>
              </div>

              <div className="flex items-center gap-2 text-xs text-[var(--brand-surface)]">
                <Truck size={18} className="text-[var(--brand-gold-light)]" />
                <span>Delivery Updates</span>
              </div>

              <div className="flex items-center gap-2 text-xs text-[var(--brand-surface)]">
                <Scissors size={18} className="text-[var(--brand-gold-light)]" />
                <span>Made for Your Style</span>
              </div>

            </div>
          </div>

        </div>

        {/* Bottom divider */}
        <div className="h-px bg-gradient-to-r from-transparent via-[var(--brand-gold)]/70 to-transparent" />

        {/* Bottom bar */}
        <div className="flex flex-col items-center justify-between gap-4 py-6 text-center sm:flex-row sm:text-left">

          <p className="text-xs text-[var(--brand-surface)]">
            © {new Date().getFullYear()} Fashion Hub & Dress Studio. All Rights Reserved.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-[var(--brand-surface)]">
            <Link
              to="/privacy-policy"
              className="transition hover:text-[var(--brand-gold-light)]"
            >
              Privacy Policy
            </Link>

            <span className="hidden h-3 w-px bg-[var(--brand-gold)]/50 sm:block" />

            <Link
              to="/terms"
              className="transition hover:text-[var(--brand-gold-light)]"
            >
              Terms & Conditions
            </Link>

            <span className="hidden h-3 w-px bg-[var(--brand-gold)]/50 sm:block" />

            <Link
              to="/return-policy"
              className="transition hover:text-[var(--brand-gold-light)]"
            >
              Return Policy
            </Link>
          </div>

        </div>

      </PageContainer>
    </footer>
  );
};

export default Footer;
