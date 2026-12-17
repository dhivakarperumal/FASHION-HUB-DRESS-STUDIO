import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import PageContainer from "../CommenComponents/PageContainer";
import ShowcaseHeading from "./ShowcaseHeading";

const genders = [
  {
    name: "Men",
    filter: "Men",
    image:
      "https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=900&q=88",
    position: "center 24%",
  },
  {
    name: "Women",
    filter: "Women",
    image:
      "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=900&q=88",
    position: "center 25%",
  },
  {
    name: "Kids",
    filter: "Kids",
    image:
      "https://images.unsplash.com/photo-1503919005314-30d93d07d823?auto=format&fit=crop&w=900&q=88",
    position: "center 25%",
  },
  {
    name: "Unisex",
    filter: "Unisex",
    image:
      "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=88",
    position: "center 25%",
  },
];

const GenderShowcase = () => (
  <section className="relative isolate overflow-hidden border-y border-[var(--brand-gold)]/55 bg-gradient-to-b from-white via-[var(--brand-background)] to-white py-8 sm:py-11 lg:py-14">
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 opacity-50 [background-image:radial-gradient(circle_at_8%_14%,rgba(212,160,23,0.2)_0,transparent_16%),radial-gradient(circle_at_92%_18%,rgba(122,31,92,0.1)_0,transparent_18%)]"
    />
    <div
      aria-hidden="true"
      className="pointer-events-none absolute bottom-0 left-0 h-8 w-full bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[var(--brand-primary-dark)] [clip-path:polygon(0_35%,18%_75%,42%_45%,66%_90%,100%_30%,100%_100%,0_100%)]"
    />

    <PageContainer className="relative z-10">
      <ShowcaseHeading
        title="Shop by Gender"
        subtitle="Fashion for Every You"
        className="mb-5 text-center sm:mb-8"
      />

      <div className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4 lg:gap-6">
        {genders.map(({ name, filter, image, position }) => (
          <Link
            key={name}
            to={`/explore?gender=${encodeURIComponent(filter)}`}
            aria-label={`Shop ${name}`}
            className="group relative mx-auto block aspect-square w-full max-w-[300px] overflow-hidden rounded-[22px] border-2 border-[var(--brand-gold)] bg-[var(--brand-border)] shadow-[0_8px_20px_rgba(74,15,53,0.08)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_14px_28px_rgba(74,15,53,0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-4 sm:aspect-auto sm:h-[260px] sm:overflow-visible sm:rounded-none sm:border-0 sm:bg-transparent sm:shadow-none sm:hover:translate-y-0 sm:hover:shadow-none lg:h-[330px] lg:max-w-none"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-1 top-2 hidden rounded-t-[48%] rounded-b-[22px] border-2 border-[var(--brand-gold)] bg-white/70 shadow-[0_8px_20px_rgba(74,15,53,0.08)] transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_14px_28px_rgba(74,15,53,0.16)] sm:block"
            />
            <span className="absolute inset-[2px] overflow-hidden rounded-[18px] bg-[var(--brand-border)] sm:inset-x-3 sm:bottom-4 sm:top-5 sm:rounded-t-[46%] sm:rounded-b-[18px]">
              <img
                src={image}
                alt=""
                loading="lazy"
                style={{ objectPosition: position }}
                className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-[var(--brand-primary-dark)]/75 via-[var(--brand-primary-dark)]/5 to-transparent sm:from-[var(--brand-primary-dark)]/65 sm:via-transparent sm:to-white/5" />
            </span>
            <span className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-2 rounded-full border border-[var(--brand-gold)] bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-3 py-1.5 font-serif text-sm font-bold text-white shadow-[0_6px_16px_rgba(74,15,53,0.22)] sm:inset-x-auto sm:bottom-2 sm:left-1/2 sm:inline-flex sm:min-w-[72%] sm:-translate-x-1/2 sm:justify-center sm:gap-3 sm:border-2 sm:px-5 sm:py-2.5 sm:text-lg">
              <span>{name}</span>
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--brand-gold-light)] text-[var(--brand-primary-dark)] sm:h-8 sm:w-8">
                <ArrowRight size={15} aria-hidden="true" />
              </span>
            </span>
          </Link>
        ))}
      </div>
    </PageContainer>
  </section>
);

export default GenderShowcase;
