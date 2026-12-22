'use client';
import { notify } from '@/components/toast';
import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { Button } from '@/components/button';
import { requestData, money, salePrice, type CartItem } from '@/lib/catalogue';
import styles from './cart-view.module.css';

export function CartView() {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[] | null>(null);
  const [error, setErrorState] = useState('');
  const setError = useCallback((message: string) => {
    setErrorState(message);
    if (message) notify('error', message);
  }, []);
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void requestData<CartItem[]>('/api/cart', { signal: controller.signal })
      .then((rows) => {
        if (!controller.signal.aborted) {
          setItems(rows);
          setError('');
        }
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted)
          setError(err instanceof Error ? err.message : 'Unable to load cart.');
      });
    return () => controller.abort();
  }, [revision, setError]);
  async function change(item: CartItem, quantity?: number) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await requestData('/api/cart', {
        method: quantity === undefined ? 'DELETE' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: item.product._id, quantity }),
      });
      notify(
        'success',
        quantity === undefined ? 'Product removed from cart.' : 'Cart quantity updated.',
      );
      setItems(await requestData<CartItem[]>('/api/cart'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update cart.');
    } finally {
      window.dispatchEvent(new Event('nitya-cart-change'));
      setBusy(false);
    }
  }
  const count = items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
  const total =
    items?.reduce(
      (sum, item) => sum + Math.round(salePrice(item.product) * 100) * item.quantity,
      0,
    ) ?? 0;
  const unavailable = items?.some((item) => item.quantity > item.product.stock) ?? false;
  return (
    <section className={styles.cart}>
      <header className="workspace-heading">
        <p className="muted-text">Personal workspace</p>
        <h1>My cart.</h1>
        <p className="muted-text">
          {items ? `${count} items in your basket` : 'Your shopping basket'}
        </p>
      </header>
      {error && (
        <div role="alert" className={styles.error}>
          {error}{' '}
          <Button
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => {
              setError('');
              setRevision((v) => v + 1);
            }}
          >
            Retry
          </Button>
        </div>
      )}
      {items === null ? (
        !error && (
          <div className={styles.skeleton} aria-busy="true">
            Loading your cart…
          </div>
        )
      ) : items.length === 0 ? (
        <div className={styles.empty}>
          <ShoppingBag size={36} />
          <h2>Your cart is empty.</h2>
          <Link className="button button-primary" href="/shop">
            Explore market
          </Link>
        </div>
      ) : (
        <div className={styles.layout}>
          <div className={styles.list}>
            {items.map((item) => (
              <article className={styles.item} key={item._id}>
                <Image
                  src={item.product.image || '/images/hero/everyday-shopping.webp'}
                  alt={item.product.name}
                  width={96}
                  height={96}
                  unoptimized
                  className={styles.image}
                />
                <div className={styles.info}>
                  <Link
                    href={`/shop/${encodeURIComponent(item.product._id)}`}
                    className={styles.name}
                  >
                    {item.product.name}
                  </Link>
                  <p className="muted-text">
                    {item.product.storeName} · {item.product.unit}
                  </p>
                  <p>{money(salePrice(item.product))} / unit</p>
                  {item.quantity > item.product.stock && (
                    <p role="status" className={styles.warning}>
                      Only {item.product.stock} available
                    </p>
                  )}
                  <div className={styles.controls}>
                    <div className={styles.stepper}>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Decrease ${item.product.name} quantity`}
                        disabled={busy || item.quantity <= 1}
                        onClick={() => void change(item, item.quantity - 1)}
                      >
                        <Minus size={16} />
                      </Button>
                      <span aria-live="polite">{item.quantity}</span>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Increase ${item.product.name} quantity`}
                        disabled={busy || item.quantity >= item.product.stock}
                        onClick={() => void change(item, item.quantity + 1)}
                      >
                        <Plus size={16} />
                      </Button>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => void change(item)}
                    >
                      <Trash2 size={16} /> Remove
                    </Button>
                  </div>
                </div>
                <strong className={styles.lineTotal}>
                  {money(salePrice(item.product) * item.quantity)}
                </strong>
              </article>
            ))}
          </div>
          <aside className={styles.summary}>
            <h2>Cart summary</h2>
            <div>
              <span>Total quantity</span>
              <span>{count}</span>
            </div>
            <div className={styles.total}>
              <span>Total price</span>
              <strong aria-live="polite">{money(total / 100)}</strong>
            </div>
            {unavailable && (
              <p className={styles.warning}>Adjust unavailable quantities before checkout.</p>
            )}
            <Button
              variant="accent"
              disabled={busy || unavailable || !!error}
              onClick={() => router.push('/dashboard?view=checkout')}
            >
              Proceed to checkout <ArrowRight size={18} />
            </Button>
            <Link href="/shop" className="auth-link">
              Continue shopping
            </Link>
          </aside>
        </div>
      )}
    </section>
  );
}
