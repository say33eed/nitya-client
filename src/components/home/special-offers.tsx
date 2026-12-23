'use client';
import { EmptyState } from '@/components/empty-state';
import { CardSkeleton } from '@/components/loading';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Reveal } from '@/components/reveal';
import { Button } from '@/components/button';
import { requestData, money, salePrice, type Product } from '@/lib/catalogue';
import styles from './special-offers.module.css';

function OfferCard({ product, index }: { product: Product; index: number }) {
  const [failed, setFailed] = useState(false);
  return (
    <Reveal as="article" className={styles.card} index={index} lift>
      <p className={styles.savings}>SAVE {product.discount}%</p>
      <div className={styles.media}>
        {product.image && !failed ? (
          <Image
            src={product.image}
            alt={product.name}
            fill
            unoptimized
            sizes="(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 25vw"
            onError={() => setFailed(true)}
          />
        ) : (
          <span>Image unavailable</span>
        )}
      </div>
      <h3>{product.name}</h3>
      <div className={styles.price}>
        <strong>{money(salePrice(product))}</strong>
        <del>{money(product.price)}</del>
      </div>
      <Link href="/shop" className="button button-primary">
        Shop Now <ArrowUpRight size={16} aria-hidden="true" />
      </Link>
    </Reveal>
  );
}

export function SpecialOffers() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void requestData<Product[]>('/api/products', { signal: controller.signal })
      .then((rows) => {
        if (!controller.signal.aborted)
          setProducts(rows.filter((p) => p.discount > 0 && p.discount <= 100 && p.stock > 0));
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [attempt]);
  return (
    <section className={styles.section} aria-labelledby="offers-title">
      <Reveal as="header" className={styles.heading}>
        <div>
          <p className={styles.kicker}>EVERYDAY SAVINGS</p>
          <h2 id="offers-title">Fresh deals. Better prices.</h2>
          <p className={styles.meta}>Save more on your everyday essentials.</p>
        </div>
      </Reveal>
      {error ? (
        <div className={styles.state} role="alert">
          Offers could not be loaded.{' '}
          <Button
            variant="outline"
            onClick={() => {
              setError(false);
              setAttempt((n) => n + 1);
            }}
          >
            Try again
          </Button>
        </div>
      ) : products === null ? (
        <div className={styles.grid} role="status" aria-label="Loading offers">
          {Array.from({ length: 4 }, (_, i) => (
            <CardSkeleton key={i} card={styles.card} media={styles.media} kind="offer" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          kind="offers"
          title="No special offers right now."
          description="Check back for new discounts on everyday essentials."
        />
      ) : (
        <div className={styles.grid}>
          {products.map((product, index) => (
            <OfferCard key={product._id} product={product} index={index} />
          ))}
        </div>
      )}
    </section>
  );
}
