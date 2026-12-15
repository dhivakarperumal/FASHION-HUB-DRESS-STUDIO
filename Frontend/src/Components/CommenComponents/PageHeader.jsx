import { Link } from "react-router-dom";

const PageHeader = ({ title, background, breadcrumbs = [], breadcrumbTitle = title }) => {
  const subtitles = {
    "About Us": "OUR STORY  •  OUR VALUES  •  YOUR TRUST",
    "Contact Us": "HERE TO HELP  •  HERE TO LISTEN",
    "Privacy Policy": "YOUR PRIVACY  •  OUR COMMITMENT",
    "My Account": "MANAGE YOUR ACCOUNT DETAILS",
    "Product Details": "DISCOVER THE DETAILS  •  CHOOSE YOUR STYLE",
    Shop: "DISCOVER YOUR PERFECT STYLE",
    Explore: "TIMELESS DESIGNS  •  EVERYDAY ELEGANCE",
    Offers: "MORE STYLES  •  BETTER SAVINGS",
    Checkout: "YOUR ORDER  •  YOUR DELIVERY  •  YOUR STYLE",
    "My Profile": "YOUR ACCOUNT  •  YOUR COLLECTIONS  •  YOUR LOANS",
    "Terms & Conditions": "A PROMISE OF TRANSPARENCY AND TRUST",
  };
  const words = title.trim().split(/\s+/);
  const accentWord = words.pop();
  const bgImage = background || "/Images/pageheader.png";
  const breadcrumbLabels = [...breadcrumbs, breadcrumbTitle];

  return (
    <div
      className="relative flex h-[180px] w-full items-center overflow-hidden sm:h-[190px] lg:h-[220px]"
    >
      <img
        src={bgImage}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover object-top"
      />
      <div className="relative z-10 mx-auto w-full max-w-[1500px] px-6 sm:px-10 lg:px-14">
        <div className="w-full max-w-[760px] text-center sm:w-[58%] sm:text-center">
          <div className="mx-auto mb-3 flex max-w-[250px] items-center justify-center gap-3 text-[var(--brand-gold)] sm:mb-4">
            <span className="h-px flex-1 bg-[var(--brand-gold)]/70" />
            <span className="h-2.5 w-2.5 rotate-45 border border-[var(--brand-gold)]" aria-hidden="true" />
            <span className="h-px flex-1 bg-[var(--brand-gold)]/70" />
          </div>
          <h1 className="font-serif text-3xl font-bold uppercase leading-none tracking-[0.04em] text-[var(--brand-primary-dark)] sm:text-3xl md:text-4xl lg:text-5xl">
            {words.length > 0 && <>{words.join(" ")} </>}
            <span>{accentWord}</span>
          </h1>
          <p className="mt-3 text-[9px] font-semibold uppercase tracking-[0.2em] text-[var(--brand-primary)] sm:mt-4 sm:text-xs md:text-sm md:tracking-[0.28em]">
            {subtitles[title] || "FASHION HUB  •  STYLE & ELEGANCE"}
          </p>
          <nav aria-label="Breadcrumb" className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-medium text-[var(--brand-primary)] sm:mt-4 sm:text-xs">
            <Link to="/" className="transition hover:text-[var(--brand-gold)]">Home</Link>
            {breadcrumbLabels.map((crumb, index) => (
              <span key={`${crumb}-${index}`} className="contents">
                <span aria-hidden="true">/</span>
                <span
                  aria-current={index === breadcrumbLabels.length - 1 ? "page" : undefined}
                  className={`max-w-[220px] truncate ${index === breadcrumbLabels.length - 1 ? "font-bold" : ""}`}
                >
                  {crumb}
                </span>
              </span>
            ))}
          </nav>
        </div>
      </div>
    </div>
  );
};

export default PageHeader;