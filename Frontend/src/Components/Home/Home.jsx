import React, { useState } from "react";
import { Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Hero from "./Hero";

const Home = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  const handleSearch = (event) => {
    event.preventDefault();
    const query = search.trim();
    if (!query) return;
    navigate(`/explore?search=${encodeURIComponent(query)}`);
  };

  return (
    <main className="relative">
      <div className="absolute inset-x-4 top-0 z-[60] -translate-y-1/2 sm:inset-x-6">
        <form
          onSubmit={handleSearch}
          role="search"
          className="mx-auto flex max-w-2xl items-center overflow-hidden rounded-full border border-[var(--brand-border)] bg-white p-1 shadow-[0_5px_18px_rgba(53,16,39,0.12)] transition focus-within:border-[var(--brand-gold)] focus-within:ring-2 focus-within:ring-[var(--brand-gold)]/20"
        >
          <label htmlFor="homepage-product-search" className="sr-only">
            Search dresses and styles
          </label>
          <input
            id="homepage-product-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search for dresses..."
            className="min-w-0 flex-1 bg-transparent px-4 py-2.5 text-sm text-[var(--brand-primary-dark)] outline-none placeholder:text-[var(--brand-muted)] sm:px-5"
          />
          <button
            type="submit"
            aria-label="Search"
            className="flex h-10 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-[#d29a2e] to-[#f5c45e] text-[#351027] transition hover:brightness-105"
          >
            <Search size={19} aria-hidden="true" />
          </button>
        </form>
      </div>
      <Hero />
    </main>
  );
};

export default Home;
