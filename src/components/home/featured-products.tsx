'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'motion/react';
import { Plus, ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/button';
import { authClient } from '@/lib/auth-client';
import { requestData, money, salePrice, type Product } from '@/lib/catalogue';
import styles from './featured-products.module.css';

function ProductCard({ product }: { product: Product }) {
  const router = useRouter();
  const { data, isPending } = authClient.useSession();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [imageFailed, setImageFailed] = useState(false);
  const reduced = useReducedMotion();
  async function add() {
    if (!data?.user) {
      router.push('/login?next=/');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      await requestData('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product._id }),
      });
      window.dispatchEvent(new Event('nitya-cart-change'));
      setMessage('Added to cart.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to add product.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <motion.article
      className={styles.card}
      initial={reduced ? false : { opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.25 }}
    >
      <div className={styles.media}>
        {!imageFailed && product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            fill
            unoptimized
            sizes="(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 25vw"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span>Image unavailable</span>
        )}
        {product.discount > 0 && <span className={styles.discount}>−{product.discount}%</span>}
      </div>
      <p className={styles.meta}>
        {product.category} · {product.storeName}
      </p>
      <h3>{product.name}</h3>
      <p className={styles.meta}>
        {product.unit} · {product.stock > 0 ? 'In stock' : 'Out of stock'}
      </p>
      <div className={styles.price}>
        <strong>{money(salePrice(product))}</strong>
        {product.discount > 0 && <del>{money(product.price)}</del>}
      </div>
      <Button
        variant="accent"
        disabled={isPending || product.stock < 1}
        loading={busy}
        onClick={() => void add()}
      >
        <Plus size={16} /> Add to Cart
      </Button>
      <p className={styles.feedback} aria-live="polite">
        {message}
      </p>
    </motion.article>
  );
}
export function FeaturedProducts({ category }: { category?: string } = {}) {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void requestData<Product[]>(
      category ? `/api/products?category=${encodeURIComponent(category)}` : '/api/products',
      { signal: controller.signal },
    )
      .then(setProducts)
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [attempt, category]);
  return (
    <section className={styles.section} aria-labelledby="featured-title">
      <header className={styles.heading}>
        <div>
          <p className={styles.kicker}>THE EVERYDAY COLLECTION</p>
          <h2 id="featured-title">{category || 'Fresh finds for every day.'}</h2>
          <p className={styles.meta}>Discover groceries for your everyday needs.</p>
        </div>
        <Link className="button button-outline" href={category ? '/' : '/shop'}>
          {category ? 'Back to home' : 'View all'} <ArrowUpRight size={16} />
        </Link>
      </header>
      {error ? (
        <div role="alert" className={styles.state}>
          Products could not be loaded.{' '}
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
        <div className={styles.grid} role="status" aria-label="Loading products">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className={styles.skeleton} />
          ))}
        </div>
      ) : products.length === 0 ? (
        <p className={styles.state}>No products are available.</p>
      ) : (
        <div className={styles.grid}>
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}
