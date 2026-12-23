'use client';
import { RecordSkeleton } from '@/components/loading';
import { notify } from '@/components/toast';
import { Reveal } from '@/components/reveal';
import { useCallback, useState } from 'react';
import Image from 'next/image';
import { useAuthPrompt } from '@/components/auth-prompt';
import {
  ShoppingBasket,
  HeartPulse,
  Leaf,
  BadgePercent,
  CookingPot,
  Salad,
  Sparkles,
  Minus,
  Plus,
  X,
} from 'lucide-react';
import { Dropdown } from '@/components/dropdown';
import { Button } from '@/components/button';
import { authClient } from '@/lib/auth-client';
import { requestData, money, salePrice, type Product } from '@/lib/catalogue';
import styles from './smart-basket.module.css';
const modes = [
  {
    name: 'Everyday Essentials',
    icon: ShoppingBasket,
    groups: /vegetable|grain|pulse|egg|cooking|dairy|fruit|essential|bakery/i,
  },
  {
    name: 'Nutrition on a Budget',
    icon: HeartPulse,
    groups: /vegetable|grain|pulse|egg|dairy|fruit|fish|meat/i,
  },
  {
    name: 'Nutrition First',
    icon: Leaf,
    groups: /vegetable|grain|pulse|egg|dairy|fruit|fish|meat/i,
  },
  { name: 'Maximum Savings', icon: BadgePercent, groups: /./ },
  {
    name: 'Kitchen Restock',
    icon: CookingPot,
    groups: /grain|pulse|cooking|pantry|spice|flour|oil/i,
  },
  { name: 'Fresh & Seasonal', icon: Salad, groups: /vegetable|fruit/i },
];
type Row = { product: Product; quantity: number };
const cents = (p: Product) => Math.round(salePrice(p) * 100);
export function SmartBasket() {
  const [mode, setMode] = useState(0);
  const [budget, setBudget] = useState('1000');
  const [people, setPeople] = useState('2');
  const [days, setDays] = useState('7');
  const [rows, setRows] = useState<Row[]>([]);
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
  const [generated, setGenerated] = useState(false);
  const [cap, setCap] = useState(Infinity);
  const openAuth = useAuthPrompt();
  const { data, isPending } = authClient.useSession();
  const total = rows.reduce((sum, r) => sum + cents(r.product) * r.quantity, 0);
  const savings = rows.reduce(
    (sum, r) => sum + (Math.round(r.product.price * 100) - cents(r.product)) * r.quantity,
    0,
  );
  function reset() {
    setRows([]);
    setGenerated(false);
    setMessage('');
  }
  async function generate() {
    const limit = mode === 2 && !budget.trim() ? Infinity : Math.round(Number(budget) * 100);
    if (!(limit > 0) || (limit !== Infinity && !Number.isSafeInteger(limit))) {
      setMessage('Enter a valid positive budget.');
      return;
    }
    setBusy(true);
    setMessage('');
    setRows([]);
    setGenerated(false);
    try {
      const products = await requestData<Product[]>('/api/basket-products');
      const selected = modes[mode] ?? modes[0]!;
      const candidates = products.filter(
        (p) =>
          p.stock > 0 &&
          Number.isFinite(p.price) &&
          p.price > 0 &&
          p.discount >= 0 &&
          p.discount <= 100 &&
          selected.groups.test(p.category) &&
          (mode !== 3 || p.discount > 0),
      );
      candidates.sort((a, b) =>
        mode === 3 ? b.discount - a.discount || cents(a) - cents(b) : cents(a) - cents(b),
      );
      const result: Row[] = [];
      const groups = new Set<string>();
      let left = limit;
      const target = Math.min(30, Math.max(1, Math.ceil((Number(people) * Number(days)) / 7)));
      for (const p of candidates) {
        if (groups.has(p.category) || cents(p) > left) continue;
        result.push({ product: p, quantity: 1 });
        groups.add(p.category);
        left -= cents(p);
      }
      if (mode === 3) {
        for (const p of candidates) {
          if (result.some((r) => r.product._id === p._id) || cents(p) > left) continue;
          result.push({ product: p, quantity: 1 });
          left -= cents(p);
        }
      }
      for (let i = 1; i < target; i++) {
        for (const r of result) {
          const cost = cents(r.product);
          if (r.quantity < r.product.stock && cost <= left) {
            r.quantity++;
            left -= cost;
          }
        }
      }
      setCap(limit);
      setRows(result);
      setGenerated(true);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Unable to generate basket.');
    } finally {
      setBusy(false);
    }
  }
  function adjust(id: string, delta: number) {
    setRows((old) =>
      old
        .map((r) => (r.product._id === id ? { ...r, quantity: r.quantity + delta } : r))
        .filter((r) => r.quantity > 0),
    );
  }
  async function add() {
    if (busy || isPending) return;
    if (!data?.user) {
      openAuth('/');
      return;
    }
    setBusy(true);
    setMessage('');
    let added = 0;
    let failure = '';
    try {
      for (const r of rows) {
        for (let i = 0; i < r.quantity; i++) {
          try {
            await requestData('/api/cart', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ productId: r.product._id }),
            });
            added++;
            setRows((old) =>
              old
                .map((x) =>
                  x.product._id === r.product._id ? { ...x, quantity: x.quantity - 1 } : x,
                )
                .filter((x) => x.quantity > 0),
            );
          } catch (e) {
            failure = e instanceof Error ? e.message : 'Unable to add product.';
            break;
          }
        }
        if (failure) break;
      }
      setMessage(
        failure
          ? `${added} units added. ${failure} Remaining items are shown below.`
          : `${added} units added to your cart.`,
      );
    } finally {
      if (added) window.dispatchEvent(new Event('nitya-cart-change'));
      setBusy(false);
    }
  }
  return (
    <section className={styles.section} aria-labelledby="smart-title">
      <Reveal as="header" className={styles.heading}>
        <p>SMART BASKET</p>
        <h2 id="smart-title">Shop smarter. Live better.</h2>
        <span>Tell us what matters to you. We will build your grocery basket.</span>
      </Reveal>
      <Reveal className={styles.layout}>
        <div className={styles.panel}>
          <h3>What is your shopping priority?</h3>
          <div className={styles.modes}>
            {modes.map((m, i) => (
              <button
                key={m.name}
                type="button"
                disabled={busy}
                aria-pressed={mode === i}
                className={styles.mode}
                onClick={() => {
                  setMode(i);
                  reset();
                }}
              >
                <m.icon size={22} />
                <span>{m.name}</span>
              </button>
            ))}
          </div>
          <label>
            {mode === 2 ? 'Preferred budget (optional)' : 'Maximum budget (৳)'}
            <input
              type="number"
              min="1"
              value={budget}
              disabled={busy}
              onChange={(e) => {
                setBudget(e.target.value);
                reset();
              }}
            />
          </label>
          <div className={styles.fields}>
            <div className={styles.field}>
              <span>Household size</span>
              <Dropdown
                label="Household size"
                value={people}
                disabled={busy}
                onChange={(v) => {
                  setPeople(v);
                  reset();
                }}
                options={Array.from({ length: 8 }, (_, i) => ({
                  value: String(i + 1),
                  label: `${i + 1} ${i === 0 ? 'person' : 'people'}`,
                }))}
              />
            </div>
            <div className={styles.field}>
              <span>Shopping period</span>
              <Dropdown
                label="Shopping period"
                value={days}
                disabled={busy}
                onChange={(v) => {
                  setDays(v);
                  reset();
                }}
                options={[
                  { value: '1', label: '1 day' },
                  { value: '3', label: '3 days' },
                  { value: '7', label: '1 week' },
                  { value: '14', label: '2 weeks' },
                  { value: '30', label: '1 month' },
                ]}
              />
            </div>
          </div>
          <Button
            variant="accent"
            loading={busy && !generated}
            disabled={busy}
            onClick={() => void generate()}
          >
            <Sparkles size={18} />
            {generated ? 'Regenerate basket' : 'Generate Smart Basket'}
          </Button>
        </div>
        <div className={styles.panel}>
          <h3>Your suggested basket</h3>
          {busy && !generated ? (
            <RecordSkeleton count={3} label="Generating basket" />
          ) : !generated ? (
            <p className={styles.muted}>
              Choose your priorities to discover a basket from available groceries.
            </p>
          ) : rows.length === 0 ? (
            <p className={styles.muted}>No remaining items in this basket.</p>
          ) : (
            <>
              <div className={styles.summary}>
                <strong>{money(total / 100)}</strong>
                <span>
                  Save {money(savings / 100)}
                  {Number.isFinite(cap) ? ` · ${money((cap - total) / 100)} remaining` : ''}
                </span>
              </div>
              <div className={styles.items}>
                {rows.map((r) => (
                  <div className={styles.item} key={r.product._id}>
                    <div className={styles.image}>
                      {r.product.image && (
                        <Image src={r.product.image} alt="" fill unoptimized sizes="56px" />
                      )}
                    </div>
                    <div className={styles.info}>
                      <strong>{r.product.name}</strong>
                      <span>
                        {r.product.unit} · {money(cents(r.product) / 100)}
                      </span>
                      <div className={styles.controls}>
                        <button
                          aria-label="Decrease quantity"
                          disabled={busy}
                          onClick={() => adjust(r.product._id, -1)}
                        >
                          <Minus size={16} />
                        </button>
                        {r.quantity}
                        <button
                          aria-label="Increase quantity"
                          disabled={
                            busy || r.quantity >= r.product.stock || total + cents(r.product) > cap
                          }
                          onClick={() => adjust(r.product._id, 1)}
                        >
                          <Plus size={16} />
                        </button>
                        <button
                          aria-label="Remove product"
                          disabled={busy}
                          onClick={() =>
                            setRows((old) => old.filter((x) => x.product._id !== r.product._id))
                          }
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </div>
                    <strong>{money((cents(r.product) * r.quantity) / 100)}</strong>
                  </div>
                ))}
              </div>
              <Button
                variant="primary"
                loading={busy && generated}
                disabled={busy || isPending}
                onClick={() => void add()}
              >
                <ShoppingBasket size={18} />
                Add entire basket to cart
              </Button>
            </>
          )}
          <p className={styles.muted}>
            Suggestions use food groups and available stock, not verified nutrition or seasonal
            data. Quantities are estimates, not a meal plan. Prices exclude delivery.
          </p>
        </div>
      </Reveal>
    </section>
  );
}
