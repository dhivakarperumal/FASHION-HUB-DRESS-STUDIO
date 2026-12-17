import ProductCarouselSection from "./ProductCarouselSection";

const NewArrivals = (props) => (
  <ProductCarouselSection
    {...props}
    id="new-arrivals"
    title="New Arrivals"
    description="Take a first look at the latest additions to our collection."
    surfaceClass="bg-[var(--brand-background)]"
    autoScrollInterval={4500}
  />
);

export default NewArrivals;
