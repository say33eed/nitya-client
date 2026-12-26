'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, Plus } from 'lucide-react';
import { useAuthPrompt } from '@/components/auth-prompt';
import { Button } from '@/components/button';
import { notify } from '@/components/toast';
import { authClient } from '@/lib/auth-client';
import { requestData, type Product } from '@/lib/catalogue';
import styles from './product-card-actions.module.css';

export function ProductCardActions({ product }: { product: Product }) {
  const { data, isPending, error } = authClient.useSession();
  const openAuth = useAuthPrompt();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const destination = `/shop/${encodeURIComponent(product._id)}`;
  const unavailable = product.stock < 1;

  async function add() {
    if (inFlight.current || isPending || unavailable) return;
    if (!data?.user) {
      if (error) notify('error', 'Unable to verify your session. Please try again.');
      else openAuth(window.location.pathname + window.location.search);
      return;
    }
    inFlight.current = true;
    setBusy(true);
    try {
      await requestData('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product._id, quantity: 1 }),
      });
      window.dispatchEvent(new Event('nitya-cart-change'));
      notify('success', 'Added to cart.');
    } catch (failure) {
      notify('error', failure instanceof Error ? failure.message : 'Unable to add product.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <div className={styles.actions}>
      <Button
        variant="primary"
        disabled={isPending}
        aria-label={`Details for ${product.name}`}
        onClick={() => {
          if (data?.user || error) router.push(destination);
          else openAuth(destination);
        }}
      >
        View details <ArrowUpRight size={16} aria-hidden="true" />
      </Button>
      <Button
        variant="accent"
        disabled={isPending || unavailable}
        loading={busy}
        aria-label={unavailable ? `${product.name} is out of stock` : `Add ${product.name} to cart`}
        onClick={() => void add()}
      >
        {!busy && <Plus size={16} aria-hidden="true" />}
        {unavailable ? 'Out of stock' : 'Add to Cart'}
      </Button>
    </div>
  );
}
