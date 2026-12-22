import React, { useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { RefreshCw } from "lucide-react";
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
import api from "../../api";
import { matchesGenderFilter } from "../../utils/shopFilters";
import HomeSkeleton from "./HomeSkeleton";

const defaultHomeSections = [
  { id: "featured-styles", visible: true, position: 1 },
  { id: "men-products", visible: true, position: 2 },
  { id: "women-products", visible: true, position: 3 },
  { id: "kids-products", visible: true, position: 4 },
  { id: "trending-styles", visible: true, position: 5 },
  { id: "new-arrivals", visible: true, position: 6 },
];

const HomeProductsSkeleton = ({ sections }) => (
  <div role="status" aria-label="Loading styles" aria-busy="true">
    {sections
      .filter((section) => section.visible)
      .sort((first, second) => first.position - second.position)
      .map((section) => (
        <section key={section.id} aria-hidden="true" className="bg-[var(--brand-background)] py-7 sm:py-9">
          <PageContainer>
            <header className="mb-5 text-center">
              <div className="flex justify-center">
                <HomeSkeleton className="h-10 w-48 rounded-full border-2 border-[var(--brand-gold)] sm:w-56" />
              </div>
              <HomeSkeleton className="mx-auto mt-3 h-3 w-56 max-w-full" />
            </header>
            <div className="mb-3 flex justify-end gap-2">
              <HomeSkeleton className="h-8 w-8 rounded-full" />
              <HomeSkeleton className="h-8 w-8 rounded-full" />
            </div>
            <div className="flex gap-4 overflow-hidden pt-3 pb-3">
              {[0, 1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="w-full shrink-0 overflow-hidden rounded-[18px] border border-[var(--brand-border)] bg-[var(--brand-surface)] sm:w-[44%] lg:w-[calc((100%-4rem)/5)]"
                >
                  <HomeSkeleton className="aspect-square rounded-none" />
                  <div className="flex flex-col gap-3 p-3">
                    <HomeSkeleton className="h-4 w-4/5" />
                    <HomeSkeleton className="h-3 w-1/2" />
                    <HomeSkeleton className="h-5 w-2/5" />
                    <HomeSkeleton className="h-9 w-full rounded-lg" />
                  </div>
                </div>
              ))}
            </div>
          </PageContainer>
        </section>
      ))}
  </div>
);

const Home = () => {
  const navigate = useNavigate();
  const [homeSections, setHomeSections] = useState(defaultHomeSections);
  const { addToCart, toggleWishlist, wishlist } = useContext(StoreContext);
  const { products, loading, error, retry } = useHomeProducts();
  useEffect(() => {
    let active = true;
    api.get("/home-section-settings")
      .then(({ data }) => {
        if (active && Array.isArray(data)) setHomeSections(data);
      })
      .catch((requestError) => {
        console.error("Could not load home section settings:", requestError);
      });
    return () => {
      active = false;
    };
  }, []);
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
  const productSections = {
    "featured-styles": <FeaturedStyles {...carouselProps} products={products.slice(0, 12)} />,
    "men-products": <MenProducts {...carouselProps} products={products} />,
    "women-products": <WomenProducts {...carouselProps} products={products} />,
    "kids-products": <KidsProducts {...carouselProps} products={products} />,
    "trending-styles": <TrendingStyles {...carouselProps} products={trendingProducts} />,
    "new-arrivals": <NewArrivals {...carouselProps} products={products.slice(0, 12)} />,
  };
  const orderedProductSections = [...homeSections]
    .sort((first, second) => first.position - second.position)
    .filter((section) => {
      if (!section.visible || !productSections[section.id]) return false;
      const genderBySection = {
        "men-products": "Men",
        "women-products": "Women",
        "kids-products": "Kids",
      };
      const gender = genderBySection[section.id];
      return gender
        ? products.some((product) => matchesGenderFilter(product.gender, gender))
        : products.length > 0;
    });

  const homepageProductContent = [];
  orderedProductSections.forEach((section, index) => {
    homepageProductContent.push(
      <React.Fragment key={section.id}>{productSections[section.id]}</React.Fragment>
    );

    const displayedCount = index + 1;
    const isLastSection = displayedCount === orderedProductSections.length;
    if (displayedCount === 2 || (isLastSection && displayedCount < 2)) {
      homepageProductContent.push(<OfferBanner key="offer-banner" />);
    }
    if (displayedCount === 4 || (isLastSection && displayedCount < 4)) {
      homepageProductContent.push(<GenderShowcase key="gender-showcase" />);
    }
  });

  if (orderedProductSections.length === 0) {
    homepageProductContent.push(
      <OfferBanner key="offer-banner" />,
      <GenderShowcase key="gender-showcase" />
    );
  }

  return (
    <main>
      <Hero />
      <CategoryShowcase />
      {loading && (
        <HomeProductsSkeleton sections={homeSections} />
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
      {productsReady && homepageProductContent}
      {!productsReady && <OfferBanner />}
      <HomeReviews />
    </main>
  );
};

export default Home;
