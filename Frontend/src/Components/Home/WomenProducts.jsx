import ProductCarouselSection from "./ProductCarouselSection";
import { matchesGenderFilter } from "../../utils/shopFilters";

const WomenProducts = ({ products, ...carouselProps }) => {
  const womenProducts = products.filter((product) =>
    matchesGenderFilter(product.gender, "Women")
  );

  if (womenProducts.length === 0) return null;

  return (
    <ProductCarouselSection
      {...carouselProps}
      id="women-products"
      title="Women's Products"
      description="Elegant styles and contemporary favorites for women."
      surfaceClass="bg-white"
      products={womenProducts.slice(0, 12)}
      autoScrollInterval={3500}
    />
  );
};

export default WomenProducts;
