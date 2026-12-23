import { CardSkeleton, Skeleton } from '@/components/loading';
import hero from '@/components/home/hero.module.css';
import products from '@/components/home/featured-products.module.css';
import offers from '@/components/home/special-offers.module.css';
import categories from '@/components/home/shop-categories.module.css';
export default function Loading() {
  return (
    <main role="status" aria-label="Loading homepage" aria-busy="true">
      <section className={hero.hero}>
        <div className={hero.stage}>
          <div className={hero.copy}>
            <div className={hero.words}>
              <Skeleton className="nitya-hero-placeholder" width="35%" />
              <Skeleton className="nitya-hero-placeholder" height="clamp(80px, 12vw, 160px)" />
              <Skeleton className="nitya-hero-placeholder" width="75%" height={36} />
              <Skeleton className="nitya-hero-placeholder" width={140} height={52} />
            </div>
          </div>
          <div className={`${hero.visual} nitya-skeleton nitya-hero-placeholder`} />
        </div>
        <div className={hero.controls}>
          <Skeleton className="nitya-hero-placeholder" height={44} />
        </div>
      </section>
      <section className={products.section}>
        <div className={products.heading}>
          <Skeleton width="45%" height={44} />
        </div>
        <div className={products.grid}>
          {Array.from({ length: 8 }, (_, i) => (
            <CardSkeleton key={i} card={products.card} media={products.media} />
          ))}
        </div>
      </section>
      <section className={offers.section}>
        <div className={offers.heading}>
          <Skeleton width="45%" height={44} />
        </div>
        <div className={offers.grid}>
          {Array.from({ length: 4 }, (_, i) => (
            <CardSkeleton key={i} card={offers.card} media={offers.media} kind="offer" />
          ))}
        </div>
      </section>
      <section className={categories.section}>
        <div className={categories.heading}>
          <Skeleton width="45%" height={44} />
        </div>
        <div className={categories.grid}>
          {Array.from({ length: 6 }, (_, i) => (
            <CardSkeleton key={i} card={categories.card} media={categories.media} kind="category" />
          ))}
        </div>
      </section>
    </main>
  );
}
