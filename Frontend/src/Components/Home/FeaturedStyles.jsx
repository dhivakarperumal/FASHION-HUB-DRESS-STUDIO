import ProductCarouselSection from "./ProductCarouselSection";

const FeaturedStyles = (props) => (
  <ProductCarouselSection
    {...props}
    id="featured-styles"
    title="Featured Styles"
    description="Discover handpicked favorites at a price you’ll love."
    autoScrollInterval={2500}
  />
);

export default FeaturedStyles;
