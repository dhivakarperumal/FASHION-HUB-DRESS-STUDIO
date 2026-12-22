import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Quote, RefreshCw, Star } from "lucide-react";
import api from "../../api";
import PageContainer from "../CommenComponents/PageContainer";
import HomeSkeleton from "./HomeSkeleton";

const resolveReviewImage = (image) => {
  if (!image || /^(https?:|data:|blob:)/i.test(image)) return image;
  const backendUrl = (import.meta.env.VITE_BACKEND_URL || "http://localhost:5000").replace(/\/$/, "");
  return `${backendUrl}${image.startsWith("/") ? image : `/${image}`}`;
};

const HomeReviews = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);
  const reviewsTrackRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();

    const loadReviews = async () => {
      try {
        const response = await api.get("/reviews", { signal: controller.signal });
        if (!Array.isArray(response.data)) {
          throw new TypeError("The reviews response must be an array.");
        }
        setReviews(response.data.filter((review) => review.status === "Published"));
      } catch (requestError) {
        if (controller.signal.aborted) return;
        console.error("Could not load customer reviews:", requestError);
        setError(requestError.response?.data?.message || "Customer reviews are unavailable right now.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void loadReviews();
    return () => controller.abort();
  }, [retryKey]);

  const retry = () => {
    setError("");
    setLoading(true);
    setRetryKey((current) => current + 1);
  };

  const scrollReviews = (direction) => {
    const track = reviewsTrackRef.current;
    if (!track) return;
    const card = track.firstElementChild;
    const gap = Number.parseFloat(window.getComputedStyle(track).columnGap) || 16;
    track.scrollBy({
      left: direction * ((card?.getBoundingClientRect().width || track.clientWidth * 0.8) + gap),
      behavior: "smooth",
    });
  };

  return (
    <section className="relative overflow-hidden border-y border-[var(--brand-gold)]/40 bg-[#fffaf2] py-5 sm:py-6">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[var(--brand-gold)]/60 to-transparent" />
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 90"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-0 left-0 h-12 w-full text-[#4a0f35]"
      >
        <path d="M0 58 C180 92 330 16 520 50 C720 88 870 18 1080 52 C1240 78 1340 42 1440 18 L1440 90 L0 90 Z" fill="currentColor" />
        <path d="M0 48 C180 82 330 6 520 40 C720 78 870 8 1080 42 C1240 68 1340 32 1440 8" fill="none" stroke="#d4a017" strokeWidth="7" />
        <path d="M0 58 C180 92 330 16 520 50 C720 88 870 18 1080 52 C1240 78 1340 42 1440 18" fill="none" stroke="#fffaf2" strokeWidth="4" />
      </svg>

      <PageContainer className="relative z-10">
        <header className="mb-3 flex items-center justify-center gap-3 text-center sm:mb-4">
          <span aria-hidden="true" className="hidden h-px w-24 bg-gradient-to-r from-transparent to-[var(--brand-gold)] sm:block" />
          <h2 className="font-serif text-xl font-bold leading-tight text-[var(--brand-primary-dark)] sm:text-2xl xl:text-[27px]">
            What Our Customers Say
          </h2>
          <span aria-hidden="true" className="hidden h-px w-24 bg-gradient-to-l from-transparent to-[var(--brand-gold)] sm:block" />
        </header>

        {loading ? (
          <div className="flex gap-3 overflow-hidden pb-8 pt-1 sm:gap-4" role="status" aria-label="Loading customer stories">
            {[0, 1, 2, 3, 4].map((item) => (
              <article
                key={item}
                aria-hidden="true"
                className="flex min-h-[128px] w-full shrink-0 items-center gap-3 rounded-[18px] border-2 border-[var(--brand-gold)]/50 bg-white px-3 py-3 sm:w-[48%] lg:w-[calc((100%-3rem)/4)] 2xl:w-[calc((100%-4rem)/5)]"
              >
                <HomeSkeleton className="h-[76px] w-[76px] shrink-0 rounded-full" />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <HomeSkeleton className="h-3 w-2/3" />
                  <HomeSkeleton className="h-3 w-1/3" />
                  <HomeSkeleton className="h-8 w-full" />
                </div>
              </article>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-[var(--brand-danger)]/25 bg-white p-4 text-center" role="alert">
            <p className="text-sm text-[var(--brand-danger)]">{error}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-3 inline-flex items-center gap-2 rounded-full border border-[var(--brand-primary)] px-4 py-2 text-sm font-bold text-[var(--brand-primary)]"
            >
              <RefreshCw size={15} aria-hidden="true" />
              Try again
            </button>
          </div>
        ) : reviews.length === 0 ? (
          <div className="mx-auto max-w-lg rounded-xl border border-[var(--brand-gold)]/30 bg-white px-5 py-5 text-center">
            <Quote className="mx-auto mb-2 text-[var(--brand-gold)]" size={22} aria-hidden="true" />
            <p className="text-sm font-bold text-[var(--brand-primary-dark)]">Your story could be next</p>
          </div>
        ) : (
          <div className="relative">
            <button
              type="button"
              onClick={() => scrollReviews(-1)}
              aria-label="Previous customer review"
              className="absolute -left-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[var(--brand-gold)] bg-white text-[var(--brand-primary-dark)] shadow-md transition hover:bg-[var(--brand-primary)] hover:text-white sm:-left-5"
            >
              <ChevronLeft size={22} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollReviews(1)}
              aria-label="Next customer review"
              className="absolute -right-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[var(--brand-gold)] bg-white text-[var(--brand-primary-dark)] shadow-md transition hover:bg-[var(--brand-primary)] hover:text-white sm:-right-5"
            >
              <ChevronRight size={22} aria-hidden="true" />
            </button>

            <div
              ref={reviewsTrackRef}
              className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-8 pt-1 sm:gap-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              aria-label="Customer reviews"
            >
              {reviews.slice(0, 9).map((review) => {
                const reviewer = review.user_name?.trim() || "Customer";
                const rating = Math.min(5, Math.max(0, Number(review.rating) || 0));

                return (
                  <article
                    key={review.id}
                    className="flex min-h-[128px] w-full shrink-0 snap-start items-center gap-3 rounded-[18px] border-2 border-[var(--brand-gold)]/70 bg-white px-3 py-3 shadow-[0_5px_14px_rgba(74,15,53,0.08)] sm:w-[48%] lg:w-[calc((100%-3rem)/4)] 2xl:w-[calc((100%-4rem)/5)]"
                  >
                    {review.review_image ? (
                      <img
                        src={resolveReviewImage(review.review_image)}
                        alt=""
                        loading="lazy"
                        className="h-[76px] w-[76px] shrink-0 rounded-full object-cover ring-2 ring-[var(--brand-gold)]/30"
                      />
                    ) : (
                      <span className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--brand-primary)] to-[var(--brand-primary-dark)] font-serif text-2xl font-bold text-white ring-2 ring-[var(--brand-gold)]/30">
                        {reviewer.charAt(0).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-xs font-black text-[#241914] sm:text-sm xl:text-[15px]">
                        {reviewer}
                      </h3>
                      <span className="mt-1 flex text-[var(--brand-gold)]" aria-label={`${rating} out of 5 stars`}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={15}
                            className={star <= rating ? "fill-current" : "opacity-25"}
                            aria-hidden="true"
                          />
                        ))}
                      </span>
                      <p className="mt-1 line-clamp-3 text-[11px] leading-[1.35] text-[#30271b] sm:text-[12px]">
                        {review.comment ? `“${review.comment}”` : "A wonderful shopping experience!"}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </PageContainer>
    </section>
  );
};

export default HomeReviews;
