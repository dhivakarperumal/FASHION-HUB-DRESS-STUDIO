import React, { useContext, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { LoaderCircle, RefreshCw } from "lucide-react";
import Hero from "./Hero";
import OfferBanner from "./OfferBanner";
import GenderShowcase from "./GenderShowcase";
import CategoryShowcase from "./CategoryShowcase";
import FeaturedStyles from "./FeaturedStyles";
import TrendingStyles from "./TrendingStyles";
import NewArrivals from "./NewArrivals";
import MenProducts from "./MenProducts";
import WomenProducts from "./WomenProducts";
import KidsProducts from "./KidsProducts";
import AboutUs from "./AboutUs";
import HomeReviews from "./HomeReviews";
import PageContainer from "../CommenComponents/PageContainer";
import { StoreContext } from "../../PrivateRouter/StoreContext";
import useHomeProducts from "./useHomeProducts";

const Home = () => {
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, wishlist } = useContext(StoreContext);
  const { products, loading, error, retry } = useHomeProducts();
  const trendingProducts = useMemo(
    () =>
      [...products]
        .sort((first, second) => {
          const ratingDifference = second.rating - first.rating;
          if (ratingDifference !== 0) return ratingDifference;
          return new Date(second.created_at || 0) - new Date(first.created_at || 0);
        })
        .slice(0, 12),
    [products]
  );
  const carouselProps = {
    wishlist,
    onToggleWishlist: toggleWishlist,
    onAddToCart: (product, variant, size, quantity = 1) => addToCart(product, variant, size, quantity),
    onBuyNow: (product, variant, size, quantity = 1) => {
      navigate("/checkout", { state: { buyNowItem: { product, variant, size, quantity } } });
      return true;
    },
  };
  const productsReady = !loading && !error && products.length > 0;

  return (
    <main>
      <Hero />
      <CategoryShowcase />
      {loading && (
        <section className="bg-[var(--brand-background)] py-12">
          <PageContainer>
            <div className="flex items-center justify-center gap-2 text-sm text-[var(--brand-muted)]" role="status">
              <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
              Loading styles…
            </div>
          </PageContainer>
        </section>
      )}
      {!loading && error && (
        <section className="bg-[var(--brand-background)] py-8">
          <PageContainer>
            <div className="text-center" role="alert">
              <p className="text-sm text-[var(--brand-danger)]">{error}</p>
              <button
                type="button"
                onClick={retry}
                className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[var(--brand-primary)] px-4 py-2 text-sm font-bold text-[var(--brand-primary)] transition hover:bg-[var(--brand-primary)] hover:text-white"
              >
                <RefreshCw size={15} aria-hidden="true" />
                Try again
              </button>
            </div>
          </PageContainer>
        </section>
      )}
      {!loading && !error && products.length === 0 && (
        <section className="bg-[var(--brand-background)] py-8">
          <PageContainer>
            <p className="text-center text-sm text-[var(--brand-muted)]">
              No active products are available right now.
            </p>
          </PageContainer>
        </section>
      )}
      {productsReady && <FeaturedStyles {...carouselProps} products={products.slice(0, 12)} />}
      {productsReady && <GenderShowcase />}
      {productsReady && <MenProducts {...carouselProps} products={products} />}
      {productsReady && <WomenProducts {...carouselProps} products={products} />}
      {productsReady && <KidsProducts {...carouselProps} products={products} />}
      {productsReady && <TrendingStyles {...carouselProps} products={trendingProducts} />}
      <OfferBanner />
      {productsReady && <NewArrivals {...carouselProps} products={products.slice(0, 12)} />}
      <HomeReviews />
    </main>
  );
};

export default Home;
