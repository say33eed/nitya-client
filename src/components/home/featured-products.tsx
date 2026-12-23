'use client';
import { EmptyState } from '@/components/empty-state';
import { CardSkeleton } from '@/components/loading';
import { notify } from '@/components/toast';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useAuthPrompt } from '@/components/auth-prompt';
import { Reveal } from '@/components/reveal';
import { Plus, ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/button';
import { authClient } from '@/lib/auth-client';
import { requestData, money, salePrice, type Product } from '@/lib/catalogue';
import styles from './featured-products.module.css';

function ProductCard({ product, index }: { product: Product; index: number }) {
  const openAuth = useAuthPrompt();
  const { data, isPending } = authClient.useSession();
  const [busy, setBusy] = useState(false);
  const setMessage = useCallback((message: string) => {
    if (message)
      notify(
        /^(Added|Password updated|If your account exists|\d+ units added to your cart)/.test(
          message,
        )
          ? 'success'
          : /^\d+ units added\./.test(message)
            ? 'warning'
            : 'error',
        message,
      );
  }, []);
  const [imageFailed, setImageFailed] = useState(false);
  async function add() {
    if (busy || isPending) return;
    if (!data?.user) {
      openAuth('/');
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
    <Reveal as="article" className={styles.card} index={index} lift>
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
    </Reveal>
  );
}
export function FeaturedProducts({ category }: { category?: string } = {}) {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setErrorState] = useState(false);
  const setError = useCallback((failed: boolean) => {
    setErrorState(failed);
    if (failed) notify('error', 'Unable to load featured products.');
  }, []);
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
  }, [attempt, category, setError]);
  return (
    <section className={styles.section} aria-labelledby="featured-title">
      <Reveal as="header" className={styles.heading}>
        <div>
          <p className={styles.kicker}>THE EVERYDAY COLLECTION</p>
          <h2 id="featured-title">{category || 'Fresh finds for every day.'}</h2>
          <p className={styles.meta}>Discover groceries for your everyday needs.</p>
        </div>
        <Link className="button button-outline" href={category ? '/' : '/shop'}>
          {category ? 'Back to home' : 'View all'} <ArrowUpRight size={16} />
        </Link>
      </Reveal>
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
            <CardSkeleton key={i} card={styles.card} media={styles.media} kind="product" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          kind="products"
          title="No products available."
          description="Check back when fresh groceries are added to the market."
        />
      ) : (
        <div className={styles.grid}>
          {products.map((product, index) => (
            <ProductCard key={product._id} product={product} index={index} />
          ))}
        </div>
      )}
    </section>
  );
}
