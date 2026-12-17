import ProductCarouselSection from "./ProductCarouselSection";
import { matchesGenderFilter } from "../../utils/shopFilters";

const MenProducts = ({ products, ...carouselProps }) => {
  const menProducts = products.filter((product) =>
    matchesGenderFilter(product.gender, "Men")
  );

  if (menProducts.length === 0) return null;

  return (
    <ProductCarouselSection
      {...carouselProps}
      id="men-products"
      title="Men's Products"
      description="Smart, stylish and everyday essentials for men."
      surfaceClass="bg-[var(--brand-background)]"
      products={menProducts.slice(0, 12)}
      autoScrollInterval={3500}
    />
  );
};

export default MenProducts;
