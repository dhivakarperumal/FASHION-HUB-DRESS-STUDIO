import ProductCarouselSection from "./ProductCarouselSection";
import { matchesGenderFilter } from "../../utils/shopFilters";

const KidsProducts = ({ products, ...carouselProps }) => {
  const kidsProducts = products.filter((product) =>
    matchesGenderFilter(product.gender, "Kids")
  );

  if (kidsProducts.length === 0) return null;

  return (
    <ProductCarouselSection
      {...carouselProps}
      id="kids-products"
      title="Kids' Products"
      description="Comfortable and colourful looks for boys and girls."
      surfaceClass="bg-[var(--brand-background)]"
      products={kidsProducts.slice(0, 12)}
      autoScrollInterval={3500}
    />
  );
};

export default KidsProducts;
