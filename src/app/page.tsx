import { Hero } from '@/components/home/hero';

import { FeaturedProducts } from '@/components/home/featured-products';

import { SpecialOffers } from '@/components/home/special-offers';

import { ShopCategories } from '@/components/home/shop-categories';

import { WhyChoose } from '@/components/home/why-choose';

import { SmartBasket } from '@/components/home/smart-basket';

export default function HomePage() {
  return (
    <main>
      <Hero />
      <FeaturedProducts />
      <SpecialOffers />
      <ShopCategories />
      <SmartBasket />
      <WhyChoose />
    </main>
  );
}
