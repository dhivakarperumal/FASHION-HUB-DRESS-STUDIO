import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PageContainer from "../CommenComponents/PageContainer";
import api from "../../api";
import HomeSkeleton from "./HomeSkeleton";
import { resolveBackendImageUrl } from "./productDisplay";

const OfferBanner = () => {
  const [banner, setBanner] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    api.get("/banners", { params: { type: "offer" } })
      .then(({ data }) => {
        if (!isMounted) return;
        if (!Array.isArray(data)) {
          throw new TypeError("The offer banner response must be an array.");
        }

        const activeOffer = data.find(
          (item) => item?.active && item?.type === "offer" && item?.image,
        );
        setBanner(activeOffer || null);
      })
      .catch((error) => {
        if (isMounted) {
          console.error("Could not load offer banner:", error);
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) {
    return (
      <section className="bg-[var(--brand-background)] py-3 sm:py-4" aria-label="Loading special offer" role="status">
        <PageContainer className="px-3 sm:px-[3%]">
          <div aria-hidden="true" className="flex min-h-[270px] items-center justify-around gap-5 overflow-hidden rounded-[24px] border-[3px] border-[var(--brand-gold)] bg-[var(--brand-primary-dark)] px-6 py-5 sm:min-h-[150px] sm:px-8 lg:min-h-[158px]">
            <div className="flex w-1/3 flex-col items-center gap-3 sm:items-start">
              <HomeSkeleton className="h-5 w-4/5 bg-white/20" />
              <HomeSkeleton className="h-4 w-2/3 bg-white/20" />
            </div>
            <HomeSkeleton className="h-12 w-1/4 bg-white/20 sm:h-16" />
            <div className="flex w-1/3 flex-col items-center gap-3 sm:items-start">
              <HomeSkeleton className="h-5 w-4/5 bg-white/20" />
              <HomeSkeleton className="h-9 w-28 rounded-full bg-white/20" />
            </div>
          </div>
        </PageContainer>
      </section>
    );
  }

  if (!banner) return null;

  const title = typeof banner.title === "string" ? banner.title.trim() : "";
  const subtitle = typeof banner.subtitle === "string" ? banner.subtitle.trim() : "";
  const description = typeof banner.description === "string" ? banner.description.trim() : "";
  const discountMatch = title.match(/(\d+(?:\.\d+)?)\s*(%)(?:\s*(OFF))?/i);
  const titlePrefix = discountMatch ? title.slice(0, discountMatch.index).trim() : "";
  const titleSuffix = discountMatch
    ? title.slice(discountMatch.index + discountMatch[0].length).trim()
    : "";
  const bannerLink = typeof banner.link === "string" ? banner.link.trim() : "";
  const isExternalLink = /^https?:\/\//i.test(bannerLink);
  const internalLink = bannerLink.startsWith("/") || bannerLink.startsWith("#")
    ? bannerLink
    : bannerLink ? `/${bannerLink}` : "/offers";

  return (
    <section className="bg-[var(--brand-background)] py-3 sm:py-4" aria-label={subtitle || "Special offer"}>
      <PageContainer className="px-3 sm:px-[3%]">
        <div className="relative isolate flex min-h-[270px] items-center overflow-hidden rounded-[24px] border-[3px] border-[#d6a32d] bg-[#390323] px-5 py-5 text-[#fff0ba] shadow-[0_10px_24px_rgba(74,15,53,0.16)] sm:min-h-[150px] sm:px-8 lg:min-h-[158px] lg:px-10">
          <picture className="absolute inset-0 -z-20 h-full w-full">
            {banner.mobile_image && (
              <source
                media="(max-width: 767px)"
                srcSet={resolveBackendImageUrl(banner.mobile_image)}
              />
            )}
            <img
              src={resolveBackendImageUrl(banner.image)}
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-center"
            />
          </picture>
          <div className="absolute inset-0 -z-10 bg-[#36001f]/10" />
          <div className="grid w-full items-center justify-items-center gap-2 text-center sm:grid-cols-[25%_25%_20%] sm:gap-0 sm:text-left">
            <div className="sm:justify-self-start sm:pl-1 lg:pl-8">
              <p className="font-serif text-2xl italic leading-[0.82] text-[#ffd96a] sm:text-3xl xl:text-[42px]">
                {subtitle}
              </p>
              <p className="mt-1 font-serif text-lg font-bold leading-none text-[#ffe78e] sm:ml-16 sm:text-xl xl:ml-20 xl:text-[26px]">
                {titlePrefix}
              </p>
            </div>
            {discountMatch ? (
              <p className="whitespace-nowrap font-serif leading-none text-[#ffe27d]">
                <span className="text-5xl font-bold sm:text-6xl xl:text-[74px]">{discountMatch[1]}</span>
                <span className="ml-1 text-3xl font-bold sm:text-4xl xl:text-[48px]">{discountMatch[2]}</span>
                {discountMatch[3] && (
                  <span className="ml-3 text-xl font-bold sm:text-2xl xl:text-[34px]">
                    {discountMatch[3].toUpperCase()}
                  </span>
                )}
              </p>
            ) : (
              <p className="break-words font-serif text-3xl font-bold leading-none text-[#ffe27d] sm:text-4xl xl:text-5xl">
                {title}
              </p>
            )}
            <div className="flex flex-col items-center gap-2 border-t border-[#f8dc91]/70 pt-3 sm:min-h-[74px] sm:items-start sm:justify-center sm:border-l sm:border-t-0 sm:pl-10 sm:pt-0 lg:pl-12">
              <p className="whitespace-nowrap font-serif text-lg font-bold leading-none text-white sm:text-2xl xl:text-[31px]">
                {description || titleSuffix}
              </p>
              {isExternalLink ? (
                <a
                  href={bannerLink}
                  className="inline-flex h-[38px] items-center gap-3 rounded-full bg-gradient-to-r from-[#ffe393] to-[#e0ae43] px-6 text-[13px] font-extrabold text-[#32101f] shadow-[0_5px_12px_rgba(50,16,31,0.22)] transition hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#4a0f35]"
                >
                  Shop Now
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#32101f] text-[12px] text-white" aria-hidden="true">
                    &#8250;
                  </span>
                </a>
              ) : (
                <Link
                  to={internalLink}
                  className="inline-flex h-[38px] items-center gap-3 rounded-full bg-gradient-to-r from-[#ffe393] to-[#e0ae43] px-6 text-[13px] font-extrabold text-[#32101f] shadow-[0_5px_12px_rgba(50,16,31,0.22)] transition hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#4a0f35]"
                >
                  Shop Now
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#32101f] text-[12px] text-white" aria-hidden="true">
                    &#8250;
                  </span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </PageContainer>
    </section>
  );
};

export default OfferBanner;
