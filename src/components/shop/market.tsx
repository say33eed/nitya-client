'use client';
import { EmptyState } from '@/components/empty-state';
import { CardSkeleton } from '@/components/loading';
import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ProtectedLink } from '@/components/auth-prompt';
import Image from 'next/image';
import {
  Search,
  ArrowRight,
  ArrowUpRight,
  LayoutGrid,
  SlidersHorizontal,
  X,
  ShoppingBasket,
  Carrot,
  Apple,
  Wheat,
  Milk,
  Egg,
  CookingPot,
  Fish,
  Beef,
  Bean,
  CupSoda,
  Store,
  BadgePercent,
  PackageCheck,
  Wallet,
} from 'lucide-react';
import { Dropdown } from '@/components/dropdown';
import { Button } from '@/components/button';
import { Reveal } from '@/components/reveal';
import { requestData, money, salePrice, type Product } from '@/lib/catalogue';
import styles from './market.module.css';
type Result = {
  rows: Product[];
  total: number;
  categories: string[];
  stores: string[];
  maxPrice: number;
};
const sorts = [
  { value: 'default', label: 'Default order' },
  { value: 'low', label: 'Price: Low to high' },
  { value: 'high', label: 'Price: High to low' },
  { value: 'discount', label: 'Highest discount' },
];
function CategoryIcon({ category }: { category: string }) {
  const name = category.toLowerCase();
  const Icon = !name
    ? LayoutGrid
    : /vegetable|produce/.test(name)
      ? Carrot
      : /fruit/.test(name)
        ? Apple
        : /grain|rice|flour/.test(name)
          ? Wheat
          : /dairy|milk/.test(name)
            ? Milk
            : /egg/.test(name)
              ? Egg
              : /pulse|lentil|bean/.test(name)
                ? Bean
                : /fish|seafood/.test(name)
                  ? Fish
                  : /meat|poultry/.test(name)
                    ? Beef
                    : /drink|beverage/.test(name)
                      ? CupSoda
                      : /pantry|cooking|spice|oil/.test(name)
                        ? CookingPot
                        : ShoppingBasket;
  return <Icon size={24} aria-hidden="true" />;
}
function Card({ product: p, index }: { product: Product; index: number }) {
  const [failed, setFailed] = useState(false);
  return (
    <Reveal as="article" lift index={index} className={styles.card}>
      <div className={styles.media}>
        {p.image && !failed ? (
          <Image
            src={p.image}
            alt={p.name}
            fill
            unoptimized
            sizes="(max-width:767px) 50vw, 25vw"
            onError={() => setFailed(true)}
          />
        ) : (
          <ShoppingBasket />
        )}
        {p.discount > 0 && <span className={styles.badge}>−{p.discount}%</span>}
      </div>
      <p className={styles.muted}>
        {p.category} · {p.unit}
      </p>
      <h3>{p.name}</h3>
      <p className={styles.muted}>{p.storeName}</p>
      <div className={styles.price}>
        <strong>{money(salePrice(p))}</strong>
        {p.discount > 0 && <del>{money(p.price)}</del>}
      </div>
      <p className={styles.muted}>{p.stock > 0 ? 'In stock' : 'Out of stock'}</p>
      <ProtectedLink destination={`/shop/${encodeURIComponent(p._id)}`}>
        View details <ArrowUpRight size={16} />
      </ProtectedLink>
    </Reveal>
  );
}
export function Market() {
  const params = useSearchParams();
  const router = useRouter();
  const key = params.toString();
  const search = params.get('search') ?? '';
  const category = params.get('category') ?? '';
  const [query, setQuery] = useState(search);
  const [result, setResult] = useState<Result>({
    rows: [],
    total: 0,
    categories: [],
    stores: [],
    maxPrice: 0,
  });
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [draft, setDraft] = useState({ store: '', min: '', max: '', discount: '', stock: '' });
  const dialog = useRef<HTMLDialogElement>(null);
  const ceiling = Math.max(1, Math.ceil(result.maxPrice || 0), Number(draft.max) || 0);
  const upper = draft.max === '' ? ceiling : Math.max(0, Math.min(ceiling, Number(draft.max) || 0));
  const page = Math.max(1, Number(params.get('page')) || 1);
  const pages = Math.max(1, Math.ceil(result.total / 12));
  const update = useCallback(
    (changes: Record<string, string>) => {
      const next = new URLSearchParams(key);
      for (const [k, v] of Object.entries(changes)) {
        if (v) next.set(k, v);
        else next.delete(k);
      }
      router.replace(`/shop${next.size ? '?' + next.toString() : ''}`, { scroll: false });
    },
    [key, router],
  );
  useEffect(() => {
    const t = setTimeout(() => setQuery(search), 0);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => {
    const t = setTimeout(() => {
      if (query.trim() !== search) update({ search: query.trim(), page: '' });
    }, 350);
    return () => clearTimeout(t);
  }, [query, search, update]);
  useEffect(() => {
    const controller = new AbortController();
    const t = setTimeout(() => {
      setStatus('loading');
      requestData<Result>(`/api/market?${key}`, { signal: controller.signal })
        .then((data) => {
          if (!controller.signal.aborted) {
            setResult(data);
            setStatus('ready');
          }
        })
        .catch((e) => {
          if (!controller.signal.aborted) {
            setError(e instanceof Error ? e.message : 'Unable to load products.');
            setStatus('error');
          }
        });
    }, 0);
    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [key, retry]);
  function openFilters() {
    setDraft({
      store: params.get('store') ?? '',
      min: '',
      max: params.get('max') ?? '',
      discount: params.get('discount') ?? '',
      stock: params.get('stock') ?? '',
    });
    dialog.current?.showModal();
  }
  return (
    <main className={styles.market}>
      <Reveal as="header" className={styles.hero}>
        <p>THE NITYA MARKET</p>
        <h1>
          Fresh finds.
          <br />
          Everyday essentials.
        </h1>
        <span>Your entire grocery market, in one place.</span>
        <form
          className={styles.search}
          onSubmit={(e) => {
            e.preventDefault();
            update({ search: query.trim(), page: '' });
          }}
        >
          <Search size={20} />
          <input
            aria-label="Search groceries"
            placeholder="What are you looking for?"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              className={styles.clearSearch}
              aria-label="Clear search"
              onClick={() => {
                setQuery('');
                update({ search: '', page: '' });
              }}
            >
              <X size={18} />
            </button>
          )}
          <Button variant="accent" size="icon" type="submit" aria-label="Search">
            <ArrowRight size={20} />
          </Button>
        </form>
      </Reveal>
      <h2 className={styles.heading}>Explore the aisles</h2>
      <nav className={styles.aisles} aria-label="Categories">
        {['', ...result.categories].map((c) => (
          <button
            key={c}
            aria-pressed={category === c}
            onClick={() => update({ category: c, page: '' })}
          >
            <span className={styles.aisleIcon}>
              <CategoryIcon category={c} />
            </span>
            {c || 'Everything'}
          </button>
        ))}
      </nav>
      <div className={styles.toolbar}>
        <div>
          <h2>{category || 'All groceries'}</h2>
          <p className={styles.muted}>
            {status === 'ready' ? `${result.total} products found` : 'Browse the market'}
          </p>
        </div>
        <div className={styles.actions}>
          <Button variant="outline" onClick={openFilters}>
            <SlidersHorizontal size={17} /> Filters
          </Button>
          <Dropdown
            label="Sort by"
            value={params.get('sort') ?? 'default'}
            options={sorts}
            onChange={(v) => update({ sort: v, page: '' })}
          />
        </div>
      </div>
      <div className={styles.chips}>
        {['search', 'category', 'store', 'min', 'max', 'discount', 'stock']
          .filter((k) => params.get(k))
          .map((k) => (
            <button key={k} onClick={() => update({ [k]: '', page: '' })}>
              {k === 'discount'
                ? 'Discounted'
                : k === 'stock'
                  ? 'In stock'
                  : `${k}: ${params.get(k)}`}{' '}
              <X size={14} />
            </button>
          ))}
      </div>
      {status === 'loading' ? (
        <div className={styles.grid} role="status" aria-busy="true" aria-label="Loading products">
          {Array.from({ length: 12 }, (_, i) => (
            <CardSkeleton key={i} card={styles.card} media={styles.media} kind="product" />
          ))}
        </div>
      ) : status === 'error' ? (
        <div className={styles.empty} role="alert">
          {error}
          <Button onClick={() => setRetry((v) => v + 1)}>Retry</Button>
        </div>
      ) : result.rows.length === 0 ? (
        search ||
        category ||
        ['store', 'min', 'max', 'discount', 'stock'].some((key) => params.get(key)) ||
        page > 1 ? (
          <EmptyState
            kind="search"
            title="No results found."
            description="Try another search or adjust your filters."
          >
            <Button variant="outline" onClick={() => router.replace('/shop')}>
              Clear filters
            </Button>
          </EmptyState>
        ) : (
          <EmptyState
            kind="products"
            title="No products available."
            description="Check back when fresh groceries are added to the market."
          />
        )
      ) : (
        <div className={styles.grid}>
          {result.rows.map((p, i) => (
            <Card key={p._id} product={p} index={i} />
          ))}
        </div>
      )}
      {status === 'ready' && pages > 1 && (
        <nav className={styles.pagination} aria-label="Pagination">
          <Button
            variant="outline"
            disabled={page <= 1}
            onClick={() => update({ page: String(page - 1) })}
          >
            Previous
          </Button>
          {Array.from(
            { length: Math.min(5, pages) },
            (_, i) => Math.max(1, Math.min(page - 2, pages - 4)) + i,
          ).map((n) => (
            <Button
              key={n}
              size="sm"
              variant={n === page ? 'accent' : 'outline'}
              aria-current={n === page ? 'page' : undefined}
              onClick={() => update({ page: String(n) })}
            >
              {n}
            </Button>
          ))}
          <Button
            variant="outline"
            disabled={page >= pages}
            onClick={() => update({ page: String(page + 1) })}
          >
            Next
          </Button>
        </nav>
      )}
      <dialog
        ref={dialog}
        className={styles.drawer}
        aria-labelledby="market-filter-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            update({ ...draft, page: '' });
            dialog.current?.close();
          }}
        >
          <div className={styles.toolbar}>
            <h2 id="market-filter-title">Refine your market</h2>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close filters"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </Button>
          </div>
          <span className={styles.filterLabel}>
            <Store size={18} /> Store
          </span>
          <Dropdown
            label="Store"
            value={draft.store}
            options={[
              { value: '', label: 'All stores', icon: <Store size={16} /> },
              ...result.stores.map((s) => ({ value: s, label: s, icon: <Store size={16} /> })),
            ]}
            onChange={(store) => setDraft((d) => ({ ...d, store }))}
          />
          <fieldset className={styles.priceFilter}>
            <legend>
              <Wallet size={18} /> Maximum price
            </legend>
            <div className={styles.rangeSummary}>
              <span>{money(0)}</span>
              <strong>{upper === ceiling ? 'Any price' : `Up to ${money(upper)}`}</strong>
            </div>
            <input
              aria-label="Maximum price"
              aria-valuetext={upper === ceiling ? 'Any price' : money(upper)}
              type="range"
              min={0}
              max={ceiling}
              step={1}
              value={upper}
              style={{
                background: `linear-gradient(to right,var(--accent) ${(upper / ceiling) * 100}%,var(--muted) ${(upper / ceiling) * 100}%)`,
              }}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  min: '',
                  max: Number(e.target.value) === ceiling ? '' : e.target.value,
                }))
              }
            />
          </fieldset>
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={draft.discount === '1'}
              onChange={(e) => setDraft((d) => ({ ...d, discount: e.target.checked ? '1' : '' }))}
            />
            <BadgePercent size={18} /> Discounted products only
          </label>
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={draft.stock === '1'}
              onChange={(e) => setDraft((d) => ({ ...d, stock: e.target.checked ? '1' : '' }))}
            />
            <PackageCheck size={18} /> In-stock products only
          </label>
          <div className={styles.filterActions}>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDraft({ store: '', min: '', max: '', discount: '', stock: '' })}
            >
              Reset filters
            </Button>
            <Button variant="accent" type="submit">
              Show products
            </Button>
          </div>
        </form>
      </dialog>
    </main>
  );
}
