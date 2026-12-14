import React, { useState } from "react";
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

const getCategoryLink = (group, subcategory) => {
  const params = new URLSearchParams({
    category: group.name,
    subcategory,
  });
  return `/explore?${params.toString()}`;
};

const CategoryShowcase = () => {
  const [activeGroupId, setActiveGroupId] = useState("women");
  const activeGroup = categoryCollections.find((group) => group.id === activeGroupId);

  return (
    <section className="relative overflow-hidden border-y border-[#e6c46e] bg-[#fffdf8] py-8 sm:py-10">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#4a0f35] via-[#d4a017] to-[#4a0f35]" />
      <PageContainer className="relative z-10">
        <div className="relative mb-5 flex justify-center">
          <span className="absolute left-0 right-0 top-1/2 h-px bg-gradient-to-r from-transparent via-[#d4a017] to-transparent" />
          <h2 className="relative rounded-full border-2 border-[#e7c566] bg-gradient-to-b from-[#7a1f5c] to-[#4a0f35] px-7 py-2 font-serif text-2xl font-bold text-white shadow-[0_4px_12px_rgba(74,15,53,0.2)] sm:px-10 sm:text-3xl">
            Shop by Category
          </h2>
        </div>

        <div
          aria-label="Shop clothing categories"
          className="mb-5 flex justify-center gap-2"
          role="tablist"
        >
          {categoryCollections.map((group) => (
            <button
              key={group.id}
              type="button"
              role="tab"
              aria-selected={activeGroupId === group.id}
              onClick={() => setActiveGroupId(group.id)}
              className={`rounded-full border px-5 py-2 text-sm font-bold transition ${
                activeGroupId === group.id
                  ? "border-[#4a0f35] bg-[#4a0f35] text-white shadow-sm"
                  : "border-[#d9c8ae] bg-white text-[#4a0f35] hover:border-[#d4a017] hover:bg-[#fff7e6]"
              }`}
            >
              {group.label}
            </button>
          ))}
        </div>

        <div
          aria-label={`${activeGroup.label} categories`}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 sm:gap-4"
          role="tabpanel"
        >
          {activeGroup.categories.map((category) => (
            <Link
              key={category.label}
              to={getCategoryLink(activeGroup, category.label)}
              className="group min-w-[145px] flex-[1_0_145px] snap-start overflow-hidden rounded-[18px] border-[1.5px] border-[#d6a64c] bg-white text-center shadow-[0_3px_10px_rgba(74,15,53,0.06)] transition duration-300 hover:-translate-y-1 hover:border-[#7a1f5c] hover:shadow-[0_10px_22px_rgba(74,15,53,0.14)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7a1f5c] focus-visible:ring-offset-2"
            >
              <div className="h-32 overflow-hidden bg-[#fbf6ef] sm:h-36 lg:h-32 xl:h-36">
                <img
                  src={getImageUrl(category.image)}
                  alt={`${category.label} collection`}
                  loading="lazy"
                  className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
                />
              </div>
              <span className="flex min-h-11 items-center justify-center border-t border-[#eadfce] px-2 py-2 text-sm font-bold text-[#30271b] transition group-hover:text-[#7a1f5c]">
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
