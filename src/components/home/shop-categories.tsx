'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, ShoppingBasket } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Button } from '@/components/button';
import { requestData } from '@/lib/catalogue';
import styles from './shop-categories.module.css';

type Category = { name: string; count: number; image?: string };

function CategoryTile({ category }: { category: Category }) {
  const [failed, setFailed] = useState(false);
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: reduced ? 0 : 0.25 }}
    >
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
            <ShoppingBasket size={32} aria-hidden="true" />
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
    </motion.div>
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
      <header className={styles.heading}>
        <p className={styles.kicker}>EXPLORE THE MARKET</p>
        <h2 id="categories-title">Find your everyday essentials.</h2>
        <p>Everything you need, organized around your everyday life.</p>
      </header>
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
            <div key={i} className={styles.skeleton} />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <p className={styles.state}>No categories are available.</p>
      ) : (
        <div className={styles.grid}>
          {categories.map((category) => (
            <CategoryTile key={category.name} category={category} />
          ))}
        </div>
      )}
    </section>
  );
}
