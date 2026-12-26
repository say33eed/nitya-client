'use client';
import { FailureState } from '@/components/failure-state';
import { ErrorPanel } from '@/components/error-page';
import { EmptyState } from '@/components/empty-state';
import { CartSkeleton } from '@/components/loading';
import { notify } from '@/components/toast';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/button';
import { money, requestData, salePrice, type CartItem } from '@/lib/catalogue';
import styles from './cart-view.module.css';
type Delivery = { name: string; phone: string; address: string };
export function CheckoutView({ name, userId }: { name: string; userId: string }) {
  const storageKey = `nitya:checkout:delivery:${userId}`;
  const router = useRouter();
  const receipt = useSearchParams().get('receipt');
  const [items, setItems] = useState<CartItem[] | null>(null);
  const [delivery, setDelivery] = useState<Delivery>({ name, phone: '', address: '' });
  const [step, setStep] = useState(1);
  const [method, setMethod] = useState('cod');
  const [busy, setBusy] = useState(false);
  const [error, setErrorState] = useState('');
  const [loadError, setLoadError] = useState('');
  const [revision, setRevision] = useState(0);
  const setError = useCallback((message: string) => {
    setErrorState(message);
    if (message) notify('error', message);
  }, []);
  const [state, setState] = useState('');
  const [key, setKey] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    if (receipt)
      void requestData<{ state: string }>(`/api/checkout/${encodeURIComponent(receipt)}`, {
        signal: controller.signal,
      })
        .then((data) => {
          setState(data.state);
          if (data.state === 'paid') notify('success', 'Payment successful.');
          else if (data.state === 'placed') notify('success', 'Order placed successfully.');
          else if (data.state === 'failed') notify('error', 'Payment failed.');
          else if (data.state === 'cancelled') notify('warning', 'Payment cancelled.');
          window.dispatchEvent(new Event('nitya-cart-change'));
        })
        .catch((cause: unknown) => {
          if (!controller.signal.aborted)
            setLoadError(cause instanceof Error ? cause.message : 'Unable to confirm payment.');
        });
    else
      void Promise.all([
        requestData<CartItem[]>('/api/cart', { signal: controller.signal }),
        requestData<Delivery | null>('/api/checkout/delivery', { signal: controller.signal }),
      ])
        .then(([data, savedDelivery]) => {
          if (controller.signal.aborted) return;
          if (savedDelivery) {
            setDelivery(savedDelivery);
          } else
            try {
              const raw = sessionStorage.getItem(storageKey);
              if (raw) {
                const saved = JSON.parse(raw) as Partial<Delivery> | null;
                if (
                  saved &&
                  typeof saved.name === 'string' &&
                  typeof saved.phone === 'string' &&
                  typeof saved.address === 'string'
                ) {
                  setDelivery({
                    name: saved.name.slice(0, 120),
                    phone: saved.phone.slice(0, 20),
                    address: saved.address.slice(0, 500),
                  });
                }
              }
            } catch {
              /* Storage may be unavailable. Checkout still works. */
            }
          setItems(data);
        })
        .catch((cause: unknown) => {
          if (!controller.signal.aborted)
            setLoadError(cause instanceof Error ? cause.message : 'Unable to load checkout.');
        });
    return () => controller.abort();
  }, [receipt, storageKey, revision]);
  function updateDelivery(value: Delivery) {
    setDelivery(value);
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      /* Keep the in-memory form usable. */
    }
  }
  async function place() {
    if (busy) return;
    setBusy(true);
    setError('');
    const id = key || crypto.randomUUID();
    setKey(id);
    try {
      const result = await requestData<{ state: string; url?: string }>('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...delivery, method, key: id }),
      });
      if (result.url) {
        window.location.assign(result.url);
        return;
      }
      if (result.state === 'reserved') {
        router.push(`/dashboard?view=checkout&receipt=${encodeURIComponent(id)}`);
        return;
      }
      setState(result.state);
      if (result.state === 'placed' || result.state === 'paid')
        notify('success', 'Order placed successfully.');
      window.dispatchEvent(new Event('nitya-cart-change'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed.');
    } finally {
      setBusy(false);
    }
  }
  async function next(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const saved = await requestData<Delivery>('/api/checkout/delivery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(delivery),
      });
      setDelivery(saved);
      try {
        sessionStorage.removeItem(storageKey);
      } catch {
        /* Storage is optional. */
      }
      setStep(2);
      notify('success', 'Delivery information saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save delivery information.');
    } finally {
      setBusy(false);
    }
  }
  const total =
    (items ?? []).reduce(
      (sum, item) => sum + Math.round(salePrice(item.product) * 100) * item.quantity,
      0,
    ) / 100;
  return (
    <section className={styles.cart}>
      <header className="workspace-heading">
        <h1>Checkout.</h1>
        <p className="muted-text">Delivery · Payment · Done</p>
      </header>
      {error && <FailureState error={error} title="Checkout could not continue." />}
      {loadError ? (
        <FailureState
          error={loadError}
          title={receipt ? 'Unable to confirm payment.' : 'Unable to load checkout.'}
          retry={() => {
            setLoadError('');
            setRevision((v) => v + 1);
          }}
        />
      ) : state === 'failed' || state === 'cancelled' ? (
        <ErrorPanel
          compact
          kind="error"
          title={state === 'cancelled' ? 'Payment cancelled.' : 'Payment not completed.'}
          description="Check your cart and order history before starting another payment."
          backHref="/dashboard?view=cart"
          backLabel="Back to cart"
        />
      ) : state ? (
        <div className={styles.empty}>
          <h2>
            {state === 'paid' || state === 'placed'
              ? 'Order placed successfully.'
              : state === 'reserved'
                ? 'Payment confirmation pending.'
                : 'Payment not completed.'}
          </h2>
          {state === 'reserved' && receipt && (
            <Button onClick={() => window.location.reload()}>Check payment status</Button>
          )}
          <Link
            className="button button-primary"
            href={state === 'paid' || state === 'placed' ? '/dashboard' : '/dashboard?view=cart'}
          >
            Continue
          </Link>
        </div>
      ) : receipt || !items ? (
        !error && <CartSkeleton checkout />
      ) : !items.length ? (
        <EmptyState
          kind="cart"
          title="Your cart is empty."
          description="Add groceries to your cart before proceeding to checkout."
          href="/shop"
          actionLabel="Explore market"
        />
      ) : (
        <div className={styles.layout}>
          <div className={styles.summary}>
            {step === 1 ? (
              <form
                onInvalid={(event) => {
                  event.preventDefault();
                  const field = event.target;
                  if (
                    field instanceof HTMLInputElement ||
                    field instanceof HTMLTextAreaElement ||
                    field instanceof HTMLSelectElement
                  )
                    notify('error', field.validationMessage);
                }}
                className="profile-form"
                onSubmit={next}
              >
                <h2>Delivery information</h2>
                <label className="auth-label">
                  Customer name
                  <input
                    className="field"
                    required
                    disabled={busy}
                    maxLength={120}
                    value={delivery.name}
                    onChange={(e) => updateDelivery({ ...delivery, name: e.target.value })}
                  />
                </label>
                <label className="auth-label">
                  Contact number
                  <input
                    className="field"
                    type="tel"
                    required
                    disabled={busy}
                    minLength={7}
                    maxLength={20}
                    value={delivery.phone}
                    onChange={(e) => updateDelivery({ ...delivery, phone: e.target.value })}
                  />
                </label>
                <label className="auth-label">
                  Delivery address
                  <textarea
                    className="field"
                    required
                    disabled={busy}
                    minLength={5}
                    maxLength={500}
                    rows={4}
                    value={delivery.address}
                    onChange={(e) => updateDelivery({ ...delivery, address: e.target.value })}
                  />
                </label>
                <Button type="submit" variant="accent" loading={busy}>
                  Continue to payment
                </Button>
              </form>
            ) : (
              <>
                <h2>Payment method</h2>
                <label>
                  <input
                    type="radio"
                    name="payment"
                    checked={method === 'cod'}
                    onChange={() => setMethod('cod')}
                    disabled={busy}
                  />{' '}
                  Cash on Delivery
                </label>
                <label>
                  <input
                    type="radio"
                    name="payment"
                    checked={method === 'online'}
                    onChange={() => setMethod('online')}
                    disabled={busy}
                  />{' '}
                  SSLCommerz sandbox
                </label>
                <Button variant="outline" disabled={busy} onClick={() => setStep(1)}>
                  Edit delivery information
                </Button>
              </>
            )}
          </div>
          <aside className={styles.summary}>
            <h2>Order summary</h2>
            {items.map((item) => (
              <div key={item._id}>
                <span>
                  {item.product.name} × {item.quantity}
                </span>
                <span>{money(salePrice(item.product) * item.quantity)}</span>
              </div>
            ))}
            <div className={styles.total}>
              <span>Total payable</span>
              <strong>{money(total)}</strong>
            </div>
            {step === 2 && (
              <Button
                variant="accent"
                loading={busy}
                disabled={items.some((item) => item.quantity > item.product.stock)}
                onClick={() => void place()}
              >
                {method === 'cod' ? 'Place order' : 'Pay securely'}
              </Button>
            )}
            <Link href="/dashboard?view=cart">Back to cart</Link>
          </aside>
        </div>
      )}
    </section>
  );
}
