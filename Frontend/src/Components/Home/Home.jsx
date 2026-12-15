import React from "react";
import Hero from "./Hero";
import GenderShowcase from "./GenderShowcase";
import CategoryShowcase from "./CategoryShowcase";
import ProductCards from "./ProductCards";
import AboutUs from "./AboutUs";

const Home = () => (
  <main>
    <Hero />
    <GenderShowcase />
    <CategoryShowcase />
    <ProductCards />
    <AboutUs />
  </main>
);

export default Home;
