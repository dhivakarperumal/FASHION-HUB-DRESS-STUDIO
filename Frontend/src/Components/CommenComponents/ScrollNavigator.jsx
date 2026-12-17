// src/components/ScrollNavigator.jsx
import React, { useEffect, useState } from "react";
import { FaWhatsapp } from "react-icons/fa";
import { ArrowUp, Phone } from "lucide-react";

const ScrollNavigator = () => {
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const updateScrollTopVisibility = () => setShowScrollTop(window.scrollY > 300);
    updateScrollTopVisibility();
    window.addEventListener("scroll", updateScrollTopVisibility, { passive: true });
    return () => window.removeEventListener("scroll", updateScrollTopVisibility);
  }, []);

  return (
    <>
      <div className="fixed right-4 bottom-5 z-30 hidden flex-col items-center gap-3 xl:flex">
        <a
          href="tel:+919659133504"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--brand-primary)] text-[var(--brand-surface)] shadow-md transition hover:scale-105 hover:bg-[var(--brand-primary-dark)]"
          aria-label="Call us"
          title="Call us"
        >
          <Phone size={22} aria-hidden="true" />
        </a>
        <a
          href="https://wa.me/919659133504"
          target="_blank"
          rel="noreferrer"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--brand-primary-light)] text-[var(--brand-surface)] shadow-md transition hover:scale-105 hover:bg-[var(--brand-primary-light)]"
          aria-label="Chat with us on WhatsApp"
          title="WhatsApp"
        >
          <FaWhatsapp size={25} aria-hidden="true" />
        </a>
        {showScrollTop && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--brand-text)] text-[var(--brand-surface)] shadow-md transition hover:scale-105 hover:bg-[var(--brand-text)]"
            aria-label="Scroll to top"
            title="Scroll to top"
          >
            <ArrowUp size={22} aria-hidden="true" />
          </button>
        )}
      </div>
    </>
  );
};

export default ScrollNavigator;