import React from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

const categoryCollections = [
  {
    name: "Men's Clothing",
    label: "Men",
    description: "Everyday essentials and refined occasion wear.",
    image:
      "https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=1000&q=85",
    imagePosition: "object-center",
    subcategories: ["Shirts", "T-Shirts", "Kurtas", "Jeans", "Trousers", "Jackets"],
  },
  {
    name: "Women's Clothing",
    label: "Women",
    description: "From timeless tradition to modern statement looks.",
    image:
      "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1000&q=85",
    imagePosition: "object-center",
    subcategories: ["Sarees", "Lehengas", "Kurtis", "Dresses", "Gowns", "Western Wear"],
  },
  {
    name: "Kids Clothing",
    label: "Kids",
    description: "Comfortable, colorful styles for little stars.",
    image:
      "https://images.unsplash.com/photo-1503919005314-30d93d07d823?auto=format&fit=crop&w=1000&q=85",
    imagePosition: "object-center",
    subcategories: ["Baby Wear", "Boys' Wear", "Girls' Wear", "Ethnic Wear", "Party Wear", "Everyday Wear"],
  },
];

const getCategoryLink = (category, subcategory) => {
  const params = new URLSearchParams({ category: category.name });
  if (subcategory) params.set("subcategory", subcategory);
  return `/explore?${params.toString()}`;
};

const CategoryShowcase = () => (
  <section className="bg-[#fffaf2] px-5 py-14 sm:px-8 sm:py-18 lg:px-12 lg:py-20">
    <div className="mx-auto max-w-[1440px]">
      <div className="mb-9 text-center sm:mb-12">
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.24em] text-[#b77917]">
          Find your style
        </p>
        <h2 className="font-serif text-3xl font-bold tracking-tight text-[#4a0f35] sm:text-4xl">
          Shop by Category
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-[#71685e] sm:text-base">
          Thoughtfully chosen styles for every wardrobe and every occasion.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {categoryCollections.map((category) => (
          <article
            key={category.name}
            className="overflow-hidden rounded-3xl border border-[#eadcc8] bg-white shadow-[0_12px_36px_rgba(74,15,53,0.07)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_42px_rgba(74,15,53,0.12)]"
          >
            <Link
              to={getCategoryLink(category)}
              className="group relative block aspect-[4/3] overflow-hidden"
              aria-label={`Shop ${category.label}`}
            >
              <img
                src={category.image}
                alt={`${category.label} fashion collection`}
                loading="lazy"
                className={`h-full w-full object-cover transition duration-700 group-hover:scale-105 ${category.imagePosition}`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#24121d]/80 via-[#24121d]/15 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-6">
                <div>
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#f5d17c]">
                    Curated collection
                  </p>
                  <h3 className="font-serif text-3xl font-bold text-white sm:text-4xl">
                    {category.label}
                  </h3>
                  <p className="mt-2 max-w-xs text-sm leading-5 text-white/85">
                    {category.description}
                  </p>
                </div>
                <span className="mb-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f5d17c] text-[#4a0f35] transition group-hover:rotate-45">
                  <ArrowUpRight size={20} aria-hidden="true" />
                </span>
              </div>
            </Link>

            <div className="flex flex-wrap gap-2 p-4 sm:p-5">
              {category.subcategories.map((subcategory) => (
                <Link
                  key={subcategory}
                  to={getCategoryLink(category, subcategory)}
                  className="rounded-full border border-[#eadcc8] bg-[#fffaf2] px-3 py-1.5 text-xs font-semibold text-[#5b3449] transition hover:border-[#d4a017] hover:bg-[#fff3d4] hover:text-[#4a0f35] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a017]"
                >
                  {subcategory}
                </Link>
              ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  </section>
);

export default CategoryShowcase;
