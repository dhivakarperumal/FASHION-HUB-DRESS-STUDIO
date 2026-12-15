import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, BadgeCheck, LoaderCircle, Quote, RefreshCw, Star } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../../api";
import PageContainer from "../CommenComponents/PageContainer";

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

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return 0;
    return reviews.reduce((total, review) => total + (Number(review.rating) || 0), 0) / reviews.length;
  }, [reviews]);

  const retry = () => {
    setError("");
    setLoading(true);
    setRetryKey((current) => current + 1);
  };

  return (
    <section className="relative overflow-hidden border-y border-[var(--brand-gold)]/40 bg-gradient-to-br from-white via-[var(--brand-background)] to-white py-12 sm:py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[var(--brand-gold)]/10 blur-3xl"
      />
      <PageContainer className="relative">
        <header className="mb-8 flex flex-col gap-5 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-xs font-black uppercase tracking-[0.24em] text-[var(--brand-gold)]">
              Worn with love
            </p>
            <h2 className="font-serif text-3xl font-bold text-[var(--brand-primary-dark)] sm:text-4xl">
              Stories from our customers
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--brand-muted)] sm:text-base">
              Real experiences, shared by the people who make Fashion Hub special.
            </p>
          </div>
          {!loading && !error && reviews.length > 0 && (
            <div className="flex items-center gap-3 self-start rounded-2xl border border-[var(--brand-gold)]/40 bg-white/80 px-4 py-3 shadow-sm sm:self-auto">
              <span className="font-serif text-3xl font-bold text-[var(--brand-primary)]">
                {averageRating.toFixed(1)}
              </span>
              <span>
                <span className="flex text-[var(--brand-gold)]" aria-label={`${averageRating.toFixed(1)} out of 5 stars`}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      size={15}
                      className={star <= Math.round(averageRating) ? "fill-current" : "opacity-30"}
                      aria-hidden="true"
                    />
                  ))}
                </span>
                <span className="mt-1 block text-xs font-semibold text-[var(--brand-muted)]">
                  From {reviews.length} published {reviews.length === 1 ? "review" : "reviews"}
                </span>
              </span>
            </div>
          )}
        </header>

        {loading ? (
          <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-[var(--brand-muted)]" role="status">
            <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
            Loading customer stories…
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-[var(--brand-danger)]/25 bg-white/80 p-6 text-center" role="alert">
            <p className="text-sm text-[var(--brand-danger)]">{error}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-[var(--brand-primary)] px-4 py-2 text-sm font-bold text-[var(--brand-primary)] transition hover:bg-[var(--brand-primary)] hover:text-white"
            >
              <RefreshCw size={15} aria-hidden="true" />
              Try again
            </button>
          </div>
        ) : reviews.length === 0 ? (
          <div className="rounded-2xl border border-[var(--brand-gold)]/30 bg-white/70 px-6 py-10 text-center">
            <Quote className="mx-auto mb-3 text-[var(--brand-gold)]" size={28} aria-hidden="true" />
            <p className="font-serif text-xl font-bold text-[var(--brand-primary-dark)]">
              Your story could be next
            </p>
            <p className="mt-2 text-sm text-[var(--brand-muted)]">
              Customer reviews will appear here once they are published.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {reviews.slice(0, 6).map((review) => {
                const reviewer = review.user_name?.trim() || "Customer";
                const rating = Math.min(5, Math.max(0, Number(review.rating) || 0));
                const reviewDate = new Date(review.created_at);
                const dateLabel = Number.isNaN(reviewDate.getTime())
                  ? ""
                  : reviewDate.toLocaleDateString(undefined, {
                      month: "short",
                      year: "numeric",
                    });

                return (
                  <article
                    key={review.id}
                    className="group relative flex min-h-64 flex-col overflow-hidden rounded-2xl border border-[var(--brand-gold)]/25 bg-white p-5 shadow-[0_8px_24px_rgba(74,15,53,0.06)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_16px_34px_rgba(74,15,53,0.12)] sm:p-6"
                  >
                    <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-gold)] to-[var(--brand-primary)]" />
                    <div className="mb-4 flex items-start justify-between gap-3">
                      <span className="flex gap-0.5 text-[var(--brand-gold)]" aria-label={`${rating} out of 5 stars`}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={16}
                            className={star <= rating ? "fill-current" : "opacity-25"}
                            aria-hidden="true"
                          />
                        ))}
                      </span>
                      <Quote size={22} className="shrink-0 text-[var(--brand-gold)]/45" aria-hidden="true" />
                    </div>

                    <p className="flex-1 whitespace-pre-line text-sm leading-6 text-[var(--brand-text)] sm:text-[15px]">
                      “{review.comment}”
                    </p>

                    {review.review_image && (
                      <img
                        src={resolveReviewImage(review.review_image)}
                        alt={`Review shared by ${reviewer}`}
                        loading="lazy"
                        className="mt-4 h-32 w-full rounded-xl object-cover"
                      />
                    )}

                    {review.admin_reply && (
                      <div className="mt-4 rounded-xl bg-[var(--brand-background)] px-3 py-2.5">
                        <p className="text-[10px] font-black uppercase tracking-wider text-[var(--brand-primary)]">
                          A note from our team
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--brand-muted)]">
                          {review.admin_reply}
                        </p>
                      </div>
                    )}

                    <footer className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--brand-border)] pt-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--brand-primary)] to-[var(--brand-primary-dark)] font-serif font-bold text-white">
                          {reviewer.charAt(0).toUpperCase()}
                        </span>
                        <span className="min-w-0">
                          <span className="flex items-center gap-1 text-sm font-bold text-[var(--brand-primary-dark)]">
                            <span className="truncate">{reviewer}</span>
                            <BadgeCheck size={14} className="shrink-0 text-[var(--brand-gold)]" aria-label="Published customer review" />
                          </span>
                          <span className="block truncate text-xs text-[var(--brand-muted)]">
                            {review.product_name || "Fashion Hub Dress Studio"}
                          </span>
                        </span>
                      </div>
                      {dateLabel && (
                        <time
                          dateTime={reviewDate.toISOString()}
                          className="shrink-0 text-[11px] font-medium text-[var(--brand-muted)]"
                        >
                          {dateLabel}
                        </time>
                      )}
                    </footer>
                  </article>
                );
              })}
            </div>
            <div className="mt-8 text-center">
              <Link
                to="/explore?tab=reviews"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--brand-primary)] px-5 py-2.5 text-sm font-bold text-[var(--brand-primary)] transition hover:bg-[var(--brand-primary)] hover:text-white"
              >
                Read all reviews
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </>
        )}
      </PageContainer>
    </section>
  );
};

export default HomeReviews;
