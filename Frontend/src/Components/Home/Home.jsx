import React from "react";
import Hero from "./Hero";
import CategoryShowcase from "./CategoryShowcase";
import ProductCards from "./ProductCards";
import AboutUs from "./AboutUs";

const Home = () => (
  <main>
    <Hero />
    
    <CategoryShowcase />
    <ProductCards />
    <AboutUs />
  </main>
);

export default Home;
