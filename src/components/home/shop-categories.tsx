'use client';
import { EmptyState } from '@/components/empty-state';
import { CardSkeleton } from '@/components/loading';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { CategoryIcon } from '@/components/category-icon';
import { Reveal } from '@/components/reveal';
import { Button } from '@/components/button';
import { requestData } from '@/lib/catalogue';
import styles from './shop-categories.module.css';

type Category = { name: string; count: number; image?: string | null; icon?: string | null };

function CategoryTile({ category, index }: { category: Category; index: number }) {
  const [failed, setFailed] = useState(false);
  return (
    <Reveal as="div" index={index} lift>
      <Link className={styles.card} href={`/shop?category=${encodeURIComponent(category.name)}`}>
        <div className={styles.media}>
          {category.image && !failed ? (
            <Image
              src={category.image}
              alt=""
              fill
              unoptimized
              sizes="(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 17vw"
              onError={() => setFailed(true)}
            />
          ) : (
            <CategoryIcon category={category.name} icon={category.icon} />
          )}
        </div>
        <div className={styles.label}>
          <h3>{category.name}</h3>
          <ArrowUpRight size={16} aria-hidden="true" />
        </div>
        <p>
          {category.count} {category.count === 1 ? 'product' : 'products'}
        </p>
      </Link>
    </Reveal>
  );
}

export function ShopCategories() {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void requestData<Category[]>('/api/categories', { signal: controller.signal })
      .then(setCategories)
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [attempt]);
  return (
    <section className={styles.section} aria-labelledby="categories-title">
      <Reveal as="header" className={styles.heading}>
        <p className={styles.kicker}>EXPLORE THE MARKET</p>
        <h2 id="categories-title">Find your everyday essentials.</h2>
        <p>Everything you need, organized around your everyday life.</p>
      </Reveal>
      {error ? (
        <div className={styles.state} role="alert">
          Categories could not be loaded.{' '}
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
      ) : categories === null ? (
        <div className={styles.grid} role="status" aria-label="Loading categories">
          {Array.from({ length: 6 }, (_, i) => (
            <CardSkeleton key={i} card={styles.card} media={styles.media} kind="category" />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <EmptyState
          kind="categories"
          title="No categories available."
          description="Grocery categories will appear here as products are added."
        />
      ) : (
        <div className={styles.grid}>
          {categories.map((category, index) => (
            <CategoryTile key={category.name} category={category} index={index} />
          ))}
        </div>
      )}
    </section>
  );
}
