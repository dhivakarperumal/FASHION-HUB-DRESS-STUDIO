import React, { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import PageContainer from "../CommenComponents/PageContainer";

const categoryCollections = [
  {
    id: "women",
    label: "Women",
    name: "Women's Clothing",
    categories: [
      {
        label: "Lehengas",
        image: "photo-1529139574466-a303027c1d8b",
      },
      {
        label: "Sarees",
        image: "photo-1539109136881-3be0616acf4b",
      },
      {
        label: "Dresses",
        image: "photo-1515886657613-9f3515b0c78f",
      },
      {
        label: "Gowns",
        image: "photo-1509631179647-0177331693ae",
      },
      {
        label: "Kurti Sets",
        image: "photo-1490481651871-ab68de25d43d",
      },
      {
        label: "Western Wear",
        image: "photo-1483985988355-763728e1935b",
      },
      {
        label: "Party Wear",
        image: "photo-1551232864-3f0890e580d9",
      },
    ],
  },
  {
    id: "men",
    label: "Men",
    name: "Men's Clothing",
    categories: [
      {
        label: "Shirts",
        image: "photo-1598033129183-c4f50c736f10",
      },
      {
        label: "T-Shirts",
        image: "photo-1523398002811-999ca8dec234",
      },
      {
        label: "Jeans",
        image: "photo-1516257984-b1b4d707412e",
      },
      {
        label: "Trousers",
        image: "photo-1488161628813-04466f872be2",
      },
      {
        label: "Kurtas",
        image: "photo-1617137968427-85924c800a22",
      },
      {
        label: "Ethnic Wear",
        image: "photo-1519085360753-af0119f7cbe7",
      },
      {
        label: "Jackets",
        image: "photo-1618354691373-d851c5c3a990",
      },
    ],
  },
  {
    id: "kids",
    label: "Kids",
    name: "Kids Clothing",
    categories: [
      {
        label: "Baby Wear",
        image: "photo-1503919005314-30d93d07d823",
      },
      {
        label: "Boys' Wear",
        image: "photo-1519238263530-99bdd11df2ea",
      },
      {
        label: "Girls' Wear",
        image: "photo-1503454537195-1dcabb73ffb9",
      },
      {
        label: "Dresses",
        image: "photo-1516627145497-ae6968895b74",
      },
      {
        label: "Ethnic Wear",
        image: "photo-1471286174890-9c112ffca5b4",
      },
      {
        label: "Party Wear",
        image: "photo-1502082553048-f009c37129b9",
      },
      {
        label: "Everyday Wear",
        image: "photo-1519457431-44ccd64a579b",
      },
    ],
  },
];

const getImageUrl = (image) =>
  `https://images.unsplash.com/${image}?auto=format&fit=crop&w=420&h=360&q=80`;

const allCategories = Array.from(
  { length: Math.max(...categoryCollections.map((group) => group.categories.length)) },
  (_, index) =>
    categoryCollections.map((group) => ({
      ...group.categories[index],
      groupId: group.id,
      groupLabel: group.label,
      groupName: group.name,
    }))
).flat();

const getCategoryLink = (category) => {
  const params = new URLSearchParams({
    category: category.groupName,
    subcategory: category.label,
  });
  return `/explore?${params.toString()}`;
};

const CategoryShowcase = () => {
  const categoriesTrackRef = useRef(null);

  const scrollCategories = (direction) => {
    const track = categoriesTrackRef.current;
    const firstCard = track?.firstElementChild;
    if (!track || !firstCard) return;

    const gap = Number.parseFloat(window.getComputedStyle(track).columnGap) || 0;
    track.scrollBy({
      left: direction * (firstCard.getBoundingClientRect().width + gap),
      behavior: "smooth",
    });
  };

  return (
    <section className="relative overflow-hidden border-y border-[var(--brand-gold)] bg-[var(--brand-background)] py-8 sm:py-10">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-gold)] to-[var(--brand-primary-dark)]" />
      <PageContainer className="relative z-10">
        <div className="mb-5 text-center">
          <div className="relative flex justify-center">
            <span className="absolute left-0 right-0 top-1/2 h-px bg-gradient-to-r from-transparent via-[var(--brand-gold)] to-transparent" />
            <h2 className="relative rounded-full border-2 border-[var(--brand-gold)] bg-gradient-to-b from-[var(--brand-primary)] to-[var(--brand-primary-dark)] px-7 py-1.5 font-serif text-xl font-bold text-[var(--brand-surface)] shadow-[0_4px_12px_rgba(var(--brand-primary-rgb),0.2)] sm:px-9 sm:text-2xl">
              Shop by Category
            </h2>
          </div>
          <p className="mt-2 text-xs font-medium tracking-wide text-[var(--brand-text)] sm:text-sm">
            Find the perfect look for every style and occasion.
          </p>
        </div>

        <div className="mb-3 flex justify-end gap-2">
          <button
            type="button"
            aria-label="Previous category"
            onClick={() => scrollCategories(-1)}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--brand-gold)] bg-[var(--brand-surface)] text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-gold-light)]/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next category"
            onClick={() => scrollCategories(1)}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--brand-gold)] bg-[var(--brand-surface)] text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-gold-light)]/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>

        <div
          ref={categoriesTrackRef}
          aria-label="All clothing categories"
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-2 sm:gap-4"
          role="region"
        >
          {allCategories.map((category) => (
            <Link
              key={`${category.groupId}-${category.label}`}
              to={getCategoryLink(category)}
              className="group min-w-[145px] flex-[1_0_145px] snap-start overflow-hidden rounded-[18px] border-[1.5px] border-[var(--brand-gold)] bg-[var(--brand-surface)] text-center shadow-[0_3px_10px_rgba(var(--brand-primary-rgb),0.06)] transition duration-300 hover:-translate-y-1 hover:border-[var(--brand-primary)] hover:shadow-[0_10px_22px_rgba(var(--brand-primary-rgb),0.14)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2 xl:flex-[0_0_calc((100%-6rem)/7)]"
            >
              <span className="relative block h-32 overflow-hidden bg-[var(--brand-background)] sm:h-36 lg:h-32 xl:h-36">
                <img
                  src={getImageUrl(category.image)}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
                />
                <span className="absolute left-2 top-2 rounded-full bg-[var(--brand-surface)]/90 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[var(--brand-primary-dark)]">
                  {category.groupLabel}
                </span>
              </span>
              <span className="flex min-h-11 items-center justify-center border-t border-[var(--brand-border)] px-2 py-2 text-sm font-bold text-[var(--brand-text)] transition group-hover:text-[var(--brand-primary)]">
                {category.label}
              </span>
            </Link>
          ))}
        </div>
      </PageContainer>
    </section>
  );
};

export default CategoryShowcase;
