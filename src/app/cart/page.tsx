'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { authClient } from '@/lib/auth-client';
import { requestData, money, salePrice, type CartItem } from '@/lib/catalogue';
export default function Page() {
  const { data, isPending } = authClient.useSession();
  const [items, setItems] = useState<CartItem[] | null>(null);
  const [error, setError] = useState(false);
  const id = data?.user?.id;
  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    void requestData<CartItem[]>('/api/cart', { signal: controller.signal })
      .then(setItems)
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [id]);
  return (
    <main className="foundation-preview">
      <h1>My cart</h1>
      {isPending ? (
        <p>Loading…</p>
      ) : !id ? (
        <Link href="/login?next=/cart" className="button button-primary mt-6">
          Sign in
        </Link>
      ) : error ? (
        <p role="alert">Unable to load cart.</p>
      ) : items === null ? (
        <p>Loading…</p>
      ) : items.length === 0 ? (
        <p>Your cart is empty.</p>
      ) : (
        <>
          <div className="mt-6 grid gap-3">
            {items.map((item) => (
              <article
                key={item._id}
                className="rounded-[18px] border border-border bg-surface p-4"
              >
                <h2>{item.product.name}</h2>
                <p>
                  {item.product.storeName} · {item.quantity} × {money(salePrice(item.product))}
                </p>
              </article>
            ))}
          </div>
          <p className="mt-4">
            Total:{' '}
            {money(items.reduce((sum, item) => sum + salePrice(item.product) * item.quantity, 0))}
          </p>
        </>
      )}
      <Link href="/" className="button button-primary mt-6">
        Continue shopping
      </Link>
    </main>
  );
}
