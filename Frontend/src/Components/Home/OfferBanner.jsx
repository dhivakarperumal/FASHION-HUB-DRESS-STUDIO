import { Link } from "react-router-dom";
import PageContainer from "../CommenComponents/PageContainer";

const OfferBanner = () => (
  <section className="bg-[var(--brand-background)] py-3 sm:py-4" aria-label="Special offer">
    <PageContainer className="px-3 sm:px-[3%]">
      <div className="relative isolate flex min-h-[230px] items-center overflow-hidden rounded-[24px] border-[3px] border-[#d6a32d] bg-[#390323] px-5 py-5 text-[#fff0ba] shadow-[0_10px_24px_rgba(74,15,53,0.16)] sm:min-h-[126px] sm:px-8 lg:min-h-[132px] lg:px-10">
        <img
          src="/Images/offerbanner.png"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 -z-10 bg-[#36001f]/10" />
        <div className="grid w-full items-center justify-items-center gap-2 text-center sm:grid-cols-[0.82fr_1.3fr_1fr] sm:gap-5 sm:text-left">
          <div className="sm:justify-self-end sm:pr-2 lg:pr-5">
            <p className="font-serif text-[32px] italic leading-[0.82] text-[#ffd96a] sm:text-[34px] lg:text-[42px]">
              Special Offer
            </p>
            <p className="mt-1 font-serif text-[19px] font-bold leading-none text-[#ffe78e] sm:ml-16 sm:text-[22px] lg:ml-20 lg:text-[26px]">
              Flat
            </p>
          </div>
          <p className="whitespace-nowrap font-serif leading-none text-[#ffe27d]">
            <span className="text-[58px] font-bold sm:text-[62px] lg:text-[74px]">20</span>
            <span className="ml-1 text-[38px] font-bold sm:text-[42px] lg:text-[48px]">%</span>
            <span className="ml-3 text-[25px] font-bold sm:text-[28px] lg:text-[34px]">OFF</span>
          </p>
          <div className="flex flex-col items-center gap-2 border-t border-[#f8dc91]/70 pt-3 sm:min-h-[74px] sm:items-start sm:justify-center sm:border-l sm:border-t-0 sm:pl-10 sm:pt-0 lg:pl-12">
            <p className="whitespace-nowrap font-serif text-[21px] font-bold leading-none text-white sm:text-[23px] lg:text-[31px]">
              On All Dresses
            </p>
            <Link
              to="/offers"
              className="inline-flex h-[38px] items-center gap-3 rounded-full bg-gradient-to-r from-[#ffe393] to-[#e0ae43] px-6 text-[13px] font-extrabold text-[#32101f] shadow-[0_5px_12px_rgba(50,16,31,0.22)] transition hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#4a0f35]"
            >
              Shop Now
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#32101f] text-[12px] text-white" aria-hidden="true">
                &#8250;
              </span>
            </Link>
          </div>
        </div>
      </div>
    </PageContainer>
  </section>
);

export default OfferBanner;
