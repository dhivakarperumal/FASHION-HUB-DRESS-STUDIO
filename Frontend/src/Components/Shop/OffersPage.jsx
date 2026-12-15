import { useContext, useMemo, useState } from "react";
import { BadgePercent, Search } from "lucide-react";
import { StoreContext } from "../../PrivateRouter/StoreContext";
import PageContainer from "../CommenComponents/PageContainer";
import PageHeader from "../CommenComponents/PageHeader";
import ProductCard from "../Home/ProductCard";
import useHomeProducts from "../Home/useHomeProducts";

const OffersPage = () => {
  const { products, loading, error, retry } = useHomeProducts();
  const {
    toggleWishlist: toggleStoreWishlist,
    wishlist: storeWishlist,
  } = useContext(StoreContext);
  const [search, setSearch] = useState("");

  const offerProducts = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();

    return products
      .filter((product) => {
        const mrp = Number(product.mrp || 0);
        const offerPrice = Number(product.offerPrice || 0);
        const hasOffer = mrp > 0 && offerPrice > 0 && offerPrice < mrp;
        const matchesSearch = `${product.name} ${product.category || ""}`
          .toLowerCase()
          .includes(searchTerm);
        return hasOffer && matchesSearch;
      })
      .sort((first, second) => {
        const firstDiscount =
          (Number(first.mrp) - Number(first.offerPrice)) / Number(first.mrp);
        const secondDiscount =
          (Number(second.mrp) - Number(second.offerPrice)) / Number(second.mrp);

        return (
          secondDiscount - firstDiscount ||
          (Number(second.mrp) - Number(second.offerPrice)) -
            (Number(first.mrp) - Number(first.offerPrice)) ||
          String(first.name).localeCompare(String(second.name))
        );
      });
  }, [products, search]);

  const isWishlisted = (productId) =>
    storeWishlist.some(
      (item) => String(item.product_id ?? item.productId ?? item.id) === String(productId)
    );

  return (
    <main className="min-h-[70vh] bg-[var(--brand-background)]">
      <PageHeader title="Offers" breadcrumbTitle="Offers" />
      <PageContainer className="py-5 sm:py-7">
        <section className="mb-6 overflow-hidden rounded-2xl border border-[var(--brand-border)] bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[#8c2c70] px-5 py-5 text-white shadow-[0_12px_30px_rgba(74,15,53,0.12)] sm:px-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15">
                <BadgePercent size={21} />
              </span>
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--brand-gold-light)]">
                  Special offers
                </p>
                <h2 className="mt-1 font-serif text-xl font-bold sm:text-2xl">
                  More styles, better savings
                </h2>
                <p className="mt-1 text-xs text-white/80 sm:text-sm">
                  Browse every product currently on offer, starting with the biggest discount.
                </p>
              </div>
            </div>
            <label className="relative block w-full sm:max-w-xs">
              <Search
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--brand-muted)]"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search offers..."
                aria-label="Search offers"
                className="h-10 w-full rounded-lg border border-white/40 bg-white py-2 pl-10 pr-4 text-sm text-[var(--brand-text)] outline-none placeholder:text-[var(--brand-muted)] focus:border-[var(--brand-gold)] focus:ring-2 focus:ring-[var(--brand-gold)]/30"
              />
            </label>
          </div>
        </section>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold text-[var(--brand-primary-dark)]" aria-live="polite">
            {loading ? "Finding the best offers..." : `${offerProducts.length} offer${offerProducts.length === 1 ? "" : "s"} available`}
          </p>
          <span className="rounded-full border border-[var(--brand-gold)]/60 bg-white px-3 py-1.5 text-[11px] font-bold text-[var(--brand-primary-dark)]">
            Biggest discount first
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-56 items-center justify-center gap-3 text-sm font-semibold text-[var(--brand-muted)]" role="status">
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--brand-primary)] border-t-transparent" />
            Loading offers...
          </div>
        ) : error ? (
          <section className="rounded-2xl border border-[var(--brand-border)] bg-white px-6 py-12 text-center shadow-sm" role="alert">
            <h2 className="font-serif text-xl font-bold text-[var(--brand-primary-dark)]">Offers couldn’t be loaded</h2>
            <p className="mt-2 text-sm text-[var(--brand-muted)]">{error}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-5 min-h-10 rounded-lg bg-[var(--brand-primary)] px-5 text-sm font-bold text-white transition hover:bg-[var(--brand-primary-dark)]"
            >
              Try Again
            </button>
          </section>
        ) : offerProducts.length ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {offerProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted={isWishlisted(product.id)}
                onToggleWishlist={(item) => void toggleStoreWishlist(item)}
              />
            ))}
          </div>
        ) : (
          <section className="rounded-2xl border border-[var(--brand-border)] bg-white px-6 py-12 text-center shadow-sm">
            <BadgePercent size={34} className="mx-auto text-[var(--brand-primary)]" aria-hidden="true" />
            <h2 className="mt-3 font-serif text-xl font-bold text-[var(--brand-primary-dark)]">
              {search ? "No matching offers" : "No offers available right now"}
            </h2>
            <p className="mt-2 text-sm text-[var(--brand-muted)]">
              {search ? "Try another product name or category." : "Check back soon for new styles and savings."}
            </p>
          </section>
        )}
      </PageContainer>
    </main>
  );
};

export default OffersPage;
