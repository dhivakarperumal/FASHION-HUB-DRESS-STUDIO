import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PageContainer from "../CommenComponents/PageContainer";
import api from "../../api";
import { resolveBackendImageUrl } from "./productDisplay";

const OfferBanner = () => {
  const [banner, setBanner] = useState(null);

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
      });

    return () => {
      isMounted = false;
    };
  }, []);

  if (!banner) return null;

  const title = typeof banner.title === "string" ? banner.title.trim() : "";
  const subtitle = typeof banner.subtitle === "string" ? banner.subtitle.trim() : "";
  const description = typeof banner.description === "string" ? banner.description.trim() : "";
  const bannerLink = typeof banner.link === "string" ? banner.link.trim() : "";
  const isExternalLink = /^https?:\/\//i.test(bannerLink);
  const internalLink = bannerLink.startsWith("/") || bannerLink.startsWith("#")
    ? bannerLink
    : "/offers";
  const shopNowClassName =
    "inline-flex h-[38px] shrink-0 items-center gap-3 rounded-full bg-gradient-to-r from-[#ffe393] to-[#e0ae43] px-6 text-[13px] font-extrabold text-[#32101f] shadow-[0_5px_12px_rgba(50,16,31,0.22)] transition hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#4a0f35]";
  const shopNowContent = (
    <>
      Shop Now
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#32101f] text-[12px] text-white" aria-hidden="true">
        &#8250;
      </span>
    </>
  );

  return (
    <section className="bg-[var(--brand-background)] py-3 sm:py-4" aria-label={title || "Special offer"}>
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
          <div className="grid w-full items-center justify-items-center gap-3 text-center sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.15fr)_minmax(0,1.3fr)] sm:gap-5 sm:text-left">
            <div className="sm:justify-self-start sm:pl-1 lg:pl-8">
              {subtitle && (
                <p className="font-serif text-2xl italic leading-tight text-[#ffd96a] sm:text-3xl xl:text-[42px]">
                  {subtitle}
                </p>
              )}
            </div>
            <p className="max-w-full break-words font-serif text-4xl font-bold leading-tight text-[#ffe27d] sm:text-5xl xl:text-[64px]">
              {title}
            </p>
            <div className="flex min-w-0 flex-col items-center gap-2 border-t border-[#f8dc91]/70 pt-3 sm:min-h-[74px] sm:items-start sm:justify-center sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0 lg:pl-10">
              {description && (
                <p className="max-w-full break-words font-serif text-lg font-bold leading-snug text-white sm:text-xl xl:text-[25px]">
                  {description}
                </p>
              )}
              {isExternalLink ? (
                <a href={bannerLink} className={shopNowClassName}>
                  {shopNowContent}
                </a>
              ) : (
                <Link to={internalLink} className={shopNowClassName}>
                  {shopNowContent}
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
