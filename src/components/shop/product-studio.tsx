'use client';
import { notify } from '@/components/toast';
import { useCallback, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft,
  Store,
  Scale,
  PackageCheck,
  BadgePercent,
  Minus,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import { Button } from '@/components/button';
import { Reveal } from '@/components/reveal';
import { money, salePrice, requestData, type Product } from '@/lib/catalogue';
import styles from './product-studio.module.css';
export function ProductStudio({ product }: { product: Product }) {
  const [qty, setQty] = useState(1);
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
  const [image, setImage] = useState(product.image || '/images/hero/everyday-shopping.webp');
  const price = salePrice(product);
  async function add() {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      await requestData('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product._id, quantity: qty }),
      });
      window.dispatchEvent(new Event('nitya-cart-change'));
      setMessage('Added to your cart.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to add product.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className={styles.studio}>
      <nav className={styles.crumb}>
        <Link href="/shop">
          <ArrowLeft size={18} /> Explore market
        </Link>
        <span>
          {product.category} / {product.name}
        </span>
      </nav>
      <div className={styles.layout}>
        <Reveal className={styles.photo}>
          <Image
            src={image}
            alt={product.name}
            fill
            unoptimized
            sizes="(max-width: 900px) 100vw, 55vw"
            onError={() => setImage('/images/hero/everyday-shopping.webp')}
          />
          <div className={styles.badges}>
            <span>{product.category}</span>
            {product.discount > 0 && (
              <span className={styles.saving}>SAVE {product.discount}%</span>
            )}
          </div>
        </Reveal>
        <div className={styles.info}>
          <Reveal className={styles.heading}>
            <div>
              <h1>{product.name}</h1>
              <p>
                <Store size={16} /> {product.storeName}
              </p>
            </div>
            <div className={styles.price}>
              <strong>{money(price)}</strong>
              {product.discount > 0 && <del>{money(product.price)}</del>}
              <small>per {product.unit}</small>
            </div>
          </Reveal>
          <div className={styles.tiles}>
            {[
              { Icon: Scale, value: product.unit, label: 'Pack size' },
              {
                Icon: PackageCheck,
                value: product.stock > 0 ? `${product.stock} units` : 'Out of stock',
                label: 'Available',
              },
              { Icon: BadgePercent, value: money(product.price - price), label: 'You save' },
            ].map(({ Icon, value, label }, i) => (
              <Reveal key={label} index={i} className={styles.tile}>
                <Icon size={22} />
                <strong>{value}</strong>
                <small>{label}</small>
              </Reveal>
            ))}
          </div>
          <Reveal className={styles.description}>
            <h2>Get to know your groceries.</h2>
            <p>{product.description || 'No description provided.'}</p>
          </Reveal>
          <section className={styles.dock}>
            <div className={styles.dockRow}>
              <div>
                <small>Your selection</small>
                <h2>
                  {qty} × {product.unit}
                </h2>
              </div>
              <div className={styles.stepper}>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Decrease quantity"
                  disabled={qty <= 1 || busy}
                  onClick={() => setQty((q) => q - 1)}
                >
                  <Minus size={18} />
                </Button>
                <strong>{qty}</strong>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Increase quantity"
                  disabled={qty >= product.stock || busy}
                  onClick={() => setQty((q) => q + 1)}
                >
                  <Plus size={18} />
                </Button>
              </div>
            </div>
            <div className={styles.dockRow}>
              <div>
                <small>Subtotal</small>
                <h2>{money(price * qty)}</h2>
                <p className={styles.saved}>Saving {money((product.price - price) * qty)}</p>
              </div>
              <Button variant="accent" loading={busy} disabled={product.stock < 1} onClick={add}>
                <ShoppingBag size={18} /> {product.stock < 1 ? 'Unavailable' : 'Add to cart'}
              </Button>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
