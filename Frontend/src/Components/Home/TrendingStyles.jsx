import ProductCarouselSection from "./ProductCarouselSection";

const TrendingStyles = (props) => (
  <ProductCarouselSection
    {...props}
    id="trending-styles"
    title="Trending Styles"
    description="Explore styles customers are loving right now."
    surfaceClass="bg-white"
    autoScrollInterval={3500}
  />
);

export default TrendingStyles;
