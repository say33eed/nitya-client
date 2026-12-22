import { Hero } from '@/components/home/hero';

import { FeaturedProducts } from '@/components/home/featured-products';

import { SpecialOffers } from '@/components/home/special-offers';

import { WhyChoose } from '@/components/home/why-choose';

export default function HomePage() {
  return (
    <main>
      <Hero />
      <FeaturedProducts />
      <SpecialOffers />
      <WhyChoose />
    </main>
  );
}
