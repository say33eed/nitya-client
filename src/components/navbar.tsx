/* eslint-disable @next/next/no-location-assign-relative-destination -- Authentication navigation refreshes session state. */
'use client';
import { notify } from '@/components/toast';

import { Suspense, useEffect, useRef, useState, type ComponentProps } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Store,
  PackagePlus,
  ShoppingBag,
  UsersRound,
  ReceiptText,
  Check,
  LayoutGrid,
  LogOut,
  Menu,
  Search,
  ShoppingBasket,
  ShoppingCart,
  Tag,
  Trash2,
  LoaderCircle,
  UserRound,
  X,
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { requestData, money, salePrice, type Product, type CartItem } from '@/lib/catalogue';
import { useAuthPrompt } from './auth-prompt';
import { ThemeControl } from './theme';
import { IntelligentCart } from './grocery-assistant';
import { CategoryIcon } from './category-icon';
import { authHref } from '@/lib/auth-destination';

function DestinationLink(props: ComponentProps<typeof Link> & { href: string }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const next =
    pathname === '/dashboard' || pathname.startsWith('/shop/')
      ? pathname + (params?.size ? `?${params.toString()}` : '')
      : (params?.get('next') ?? params?.get('authNext'));
  return <Link {...props} href={authHref(props.href, next)} />;
}

function AuthNavLink(props: ComponentProps<typeof Link> & { href: string }) {
  return (
    <Suspense fallback={<Link {...props} />}>
      <DestinationLink {...props} />
    </Suspense>
  );
}

export function Navbar() {
  const pathname = usePathname();
  return <Navigation key={pathname} pathname={pathname} />;
}

function Navigation({ pathname }: { pathname: string }) {
  const router = useRouter();
  const shopping = pathname === '/' || pathname === '/shop' || pathname.startsWith('/shop/');
  const [open, setOpen] = useState<'account' | 'mobile' | 'categories' | 'cart' | null>(null);
  const [mobileCategories, setMobileCategories] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [atTop, setAtTop] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const accountTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(accountTimer.current), []);
  const headerRef = useRef<HTMLElement>(null);
  useEffect(() => {
    let previous = Math.max(0, window.scrollY);
    const scroll = () => {
      const y = Math.max(0, window.scrollY);
      setAtTop(y <= 2);
      if (y <= 80 || open || searchOpen || headerRef.current?.querySelector(':focus-visible')) {
        setHidden(false);
        previous = y;
      } else if (Math.abs(y - previous) >= 12) {
        setHidden(y > previous);
        previous = y;
      }
    };
    window.addEventListener('scroll', scroll, { passive: true });
    const frame = window.requestAnimationFrame(scroll);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', scroll);
    };
  }, [open, searchOpen]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setOpen(null);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  const [signingOut, setSigningOut] = useState(false);
  const { data, isPending, error } = authClient.useSession();
  const openAuth = useAuthPrompt();
  const user = data?.user;
  const [cart, setCart] = useState<{ owner: string; items: CartItem[]; failed: boolean } | null>(
    null,
  );
  const [cartAttempt, setCartAttempt] = useState(0);
  const [removing, setRemoving] = useState<string[]>([]);
  const removingRef = useRef(new Set<string>());
  const cartTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(cartTimer.current), []);
  const customerId = user?.role === 'customer' ? user.id : undefined;
  const cartData = cart?.owner === customerId ? cart : null;
  const cartItems = cartData?.items ?? [];
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const cartCountLabel = !cartData || cartData.failed ? '—' : String(cartCount);
  useEffect(() => {
    if (!customerId) return;
    let controller: AbortController | undefined;
    const refresh = () => {
      controller?.abort();
      const request = new AbortController();
      controller = request;
      void requestData<CartItem[]>('/api/cart', { signal: request.signal })
        .then((items) => {
          if (!request.signal.aborted) setCart({ owner: customerId, items, failed: false });
        })
        .catch(() => {
          if (!request.signal.aborted)
            setCart((previous) => ({
              owner: customerId,
              items: previous?.owner === customerId ? previous.items : [],
              failed: true,
            }));
        });
    };
    refresh();
    window.addEventListener('nitya-cart-change', refresh);
    return () => {
      controller?.abort();
      window.removeEventListener('nitya-cart-change', refresh);
    };
  }, [customerId, cartAttempt]);
  async function removeCartItem(item: CartItem) {
    if (!customerId || removingRef.current.has(item._id)) return;
    removingRef.current.add(item._id);
    setRemoving((previous) => [...previous, item._id]);
    try {
      await requestData('/api/cart', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: item.product._id }),
      });
      setCart((previous) =>
        previous?.owner === customerId
          ? { ...previous, items: previous.items.filter((row) => row._id !== item._id) }
          : previous,
      );
      notify('success', 'Product removed from cart.');
    } catch (error) {
      notify('error', error instanceof Error ? error.message : 'Unable to remove product.');
    } finally {
      removingRef.current.delete(item._id);
      setRemoving((previous) => previous.filter((id) => id !== item._id));
      window.dispatchEvent(new Event('nitya-cart-change'));
    }
  }
  const role =
    user?.role === 'admin' ? 'Admin' : user?.role === 'manager' ? 'Store manager' : 'Customer';
  const links = [
    { href: '/', label: 'Home' },
    { href: '/shop', label: 'Shop' },
    ...(user ? [{ href: '/dashboard', label: 'Dashboard' }] : []),
  ];
  const active = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const result = await authClient.signOut();
      if (!result.error) {
        notify('success', 'Signed out successfully.', true);
        return window.location.assign('/');
      }
    } catch {
      /* Allow retry. */
    }
    notify('error', 'Unable to sign out. Please try again.');
    setSigningOut(false);
  }
  const accountItems = [
    { label: 'Overview', view: 'overview', icon: LayoutGrid },
    ...(user?.active === true && user.role === 'customer'
      ? [
          { label: 'My Cart', view: 'cart', icon: ShoppingCart },
          { label: 'My Orders', view: 'my-orders', icon: ShoppingBag },
        ]
      : []),
    ...(user?.active === true && user.role === 'manager' && user.storeId
      ? [
          { label: 'My Store', view: 'my-store', icon: Store },
          { label: 'Add Products', view: 'add-products', icon: PackagePlus },
          { label: 'Manage Orders', view: 'manage-orders', icon: ShoppingBag },
        ]
      : []),
    ...(user?.active === true && user.role === 'admin'
      ? [
          { label: 'Manage Users', view: 'managers', icon: UsersRound },
          { label: 'Transactions', view: 'transactions', icon: ReceiptText },
        ]
      : []),
    { label: 'My Profile', view: 'profile', icon: UserRound },
  ];
  const currentView =
    open && pathname === '/dashboard' && typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('view') || 'overview'
      : null;
  const account = user && (
    <>
      <div className="nav-account-summary">
        <div className="nav-account-avatar">
          {user.image && /^https?:\/\//i.test(user.image) ? (
            <Image
              src={user.image}
              width={48}
              height={48}
              alt=""
              unoptimized
              referrerPolicy="no-referrer"
            />
          ) : (
            <UserRound size={24} aria-hidden="true" />
          )}
        </div>
        <div>
          <strong>{user.name}</strong>
          <span>{role}</span>
        </div>
      </div>
      <div className="nav-account-caption">Workspace</div>
      {accountItems.map(({ label, view, icon: Icon }) => (
        <Link
          key={view}
          className="dropdown-option nav-account-item"
          href={view === 'overview' ? '/dashboard' : `/dashboard?view=${view}`}
          aria-current={currentView === view ? 'page' : undefined}
          onClick={() => setOpen(null)}
        >
          <Icon size={18} aria-hidden="true" />
          <span>{label}</span>
          <ChevronRight size={15} aria-hidden="true" />
        </Link>
      ))}
      <div className="nav-account-divider" />
      <button
        type="button"
        className="dropdown-option nav-account-logout"
        disabled={signingOut}
        onClick={signOut}
      >
        <LogOut size={18} aria-hidden="true" /> {signingOut ? 'Signing out…' : 'Logout'}
      </button>
    </>
  );
  return (
    <header
      ref={headerRef}
      className={`nav-shell${atTop ? ' nav-at-top' : ''}${hidden && !open && !searchOpen ? ' nav-hidden' : ''}`}
      onFocusCapture={() => setHidden(false)}
    >
      <nav
        className={`navbar nav-complete${shopping ? ' nav-shopping' : ''}`}
        aria-label="Main navigation"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setOpen(null);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && open) {
            e.currentTarget
              .querySelector<HTMLButtonElement>(
                open === 'mobile'
                  ? '.nav-mobile-toggle'
                  : open === 'categories'
                    ? '.nav-category-trigger'
                    : open === 'cart'
                      ? '.nav-cart-toggle'
                      : '.nav-account-toggle',
              )
              ?.focus();
            setOpen(null);
          }
        }}
      >
        <Link href="/" className="brand" aria-label="nitya home" onClick={() => setOpen(null)}>
          <Image src="/brand/icon.svg" width={36} height={36} alt="" /> <span>nitya</span>
        </Link>
        <div className="nav-desktop-links">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="nav-link"
              aria-current={active(href) ? 'page' : undefined}
              onClick={() => setOpen(null)}
            >
              {label}
            </Link>
          ))}
        </div>
        <div className="nav-actions">
          <ThemeControl />
          {shopping && !isPending && (!user || user.role === 'customer') && (
            <button
              type="button"
              className="nav-icon nav-assistant-trigger"
              aria-label="Ask AI grocery assistant"
              aria-haspopup="dialog"
              title="Ask AI"
              onClick={() => {
                setOpen(null);
                setSearchOpen(false);
                window.dispatchEvent(new Event('nitya:open-assistant'));
              }}
            >
              <IntelligentCart size={24} />
              <span>Ask AI</span>
            </button>
          )}
          {customerId ? (
            <div
              className="nav-cart-root"
              onPointerEnter={(event) => {
                if (event.pointerType !== 'mouse') return;
                window.clearTimeout(cartTimer.current);
                setOpen('cart');
              }}
              onPointerLeave={(event) => {
                if (event.pointerType !== 'mouse') return;
                window.clearTimeout(cartTimer.current);
                cartTimer.current = window.setTimeout(() => {
                  if (!headerRef.current?.querySelector('.nav-cart-root :focus-visible'))
                    setOpen((current) => (current === 'cart' ? null : current));
                }, 180);
              }}
            >
              <button
                type="button"
                className="nav-icon nav-cart nav-cart-toggle"
                aria-label={
                  !cartData || cartData.failed
                    ? 'Cart, count unavailable'
                    : `Cart, ${cartCount} products`
                }
                aria-expanded={open === 'cart'}
                aria-controls="nav-cart-preview"
                onClick={(event) => {
                  window.clearTimeout(cartTimer.current);
                  setOpen(
                    event.detail > 0 &&
                      window.matchMedia('(hover: hover) and (pointer: fine)').matches
                      ? 'cart'
                      : open === 'cart'
                        ? null
                        : 'cart',
                  );
                }}
              >
                <ShoppingCart size={21} />
                <span className="nav-cart-count" aria-hidden="true">
                  {cartCountLabel}
                </span>
              </button>
              <div
                id="nav-cart-preview"
                className="dropdown-menu nav-cart-preview"
                hidden={open !== 'cart'}
              >
                <div className="nav-cart-heading">
                  <strong>My Cart</strong>
                  <span aria-live="polite">
                    {cartData && !cartData.failed
                      ? `${cartCount} items`
                      : cartData?.failed
                        ? 'Unavailable'
                        : 'Loading…'}
                  </span>
                </div>
                {cartData?.failed ? (
                  <div className="nav-cart-message nav-recovery-message" role="alert">
                    Unable to load cart.
                    <button
                      type="button"
                      className="button button-outline"
                      onClick={() => setCartAttempt((n) => n + 1)}
                    >
                      Try again
                    </button>
                  </div>
                ) : !cartData ? (
                  <div className="nav-cart-message" role="status">
                    Loading cart…
                  </div>
                ) : !cartItems.length ? (
                  <div className="nav-cart-message">Your cart is empty.</div>
                ) : (
                  <div className="nav-cart-list">
                    {cartItems.map((item) => (
                      <div className="nav-cart-row" key={item._id}>
                        <SearchThumbnail product={item.product} />
                        <span className="nav-result-copy">
                          <strong>{item.product.name}</strong>
                          <small>
                            {item.quantity} × {money(salePrice(item.product))}
                          </small>
                        </span>
                        <span className="nav-cart-price">
                          {money(item.quantity * salePrice(item.product))}
                        </span>
                        <button
                          type="button"
                          className="nav-icon nav-cart-remove"
                          aria-label={`Remove ${item.product.name} from cart`}
                          title={`Remove ${item.product.name}`}
                          disabled={removing.includes(item._id)}
                          onClick={() => void removeCartItem(item)}
                        >
                          {removing.includes(item._id) ? (
                            <LoaderCircle
                              size={18}
                              className="nav-cart-spinner"
                              aria-hidden="true"
                            />
                          ) : (
                            <Trash2 size={18} aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                {cartData && !cartData.failed && (
                  <div className="nav-cart-subtotal">
                    <span>Subtotal</span>
                    <strong>
                      {money(
                        cartItems.reduce(
                          (sum, item) => sum + item.quantity * salePrice(item.product),
                          0,
                        ),
                      )}
                    </strong>
                  </div>
                )}
                <Link
                  href={cartData && !cartData.failed && !cartItems.length ? '/shop' : '/cart'}
                  className="button button-accent"
                  onClick={() => setOpen(null)}
                >
                  {cartData && !cartData.failed && !cartItems.length ? 'Explore Shop' : 'View Cart'}
                </Link>
              </div>
            </div>
          ) : (
            <Link
              href="/cart"
              className="nav-icon nav-cart"
              aria-label={
                customerId && (!cartData || cartData.failed)
                  ? 'Cart, count unavailable'
                  : `Cart, ${customerId ? cartCount : 0} products`
              }
              onClick={(event) => {
                setOpen(null);
                if (isPending) event.preventDefault();
                else if (!user && !error) {
                  event.preventDefault();
                  openAuth('/cart');
                }
              }}
            >
              <ShoppingCart size={21} />
              <span className="nav-cart-count" aria-hidden="true">
                {customerId ? cartCountLabel : 0}
              </span>
            </Link>
          )}
          <div className="nav-desktop-account">
            {isPending ? (
              <span
                className="nav-session-loading nitya-skeleton"
                aria-label="Loading account"
                role="status"
              />
            ) : user ? (
              <div
                className="dropdown nav-account-root"
                onPointerEnter={(event) => {
                  if (event.pointerType !== 'mouse') return;
                  window.clearTimeout(accountTimer.current);
                  setOpen('account');
                }}
                onPointerLeave={(event) => {
                  if (event.pointerType !== 'mouse') return;
                  window.clearTimeout(accountTimer.current);
                  accountTimer.current = window.setTimeout(() => {
                    if (!headerRef.current?.querySelector('.nav-account-root :focus-visible'))
                      setOpen((current) => (current === 'account' ? null : current));
                  }, 180);
                }}
              >
                <button
                  type="button"
                  className="nav-icon nav-account-toggle"
                  aria-label="Account menu"
                  aria-expanded={open === 'account'}
                  aria-controls="nav-account-menu"
                  onClick={(event) => {
                    window.clearTimeout(accountTimer.current);
                    setOpen(
                      event.detail > 0 &&
                        window.matchMedia('(hover: hover) and (pointer: fine)').matches
                        ? 'account'
                        : open === 'account'
                          ? null
                          : 'account',
                    );
                  }}
                >
                  {user.image && /^https?:\/\//i.test(user.image) ? (
                    <Image
                      src={user.image}
                      width={30}
                      height={30}
                      alt=""
                      unoptimized
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <UserRound size={21} />
                  )}
                  <ChevronDown size={14} />
                </button>
                <div
                  id="nav-account-menu"
                  className="dropdown-menu nav-account-menu"
                  hidden={open !== 'account'}
                >
                  {account}
                </div>
              </div>
            ) : (
              <>
                <AuthNavLink href="/login" className="nav-link">
                  Login
                </AuthNavLink>
                <AuthNavLink href="/register" className="button button-accent">
                  Register
                </AuthNavLink>
              </>
            )}
          </div>
          <button
            type="button"
            className="nav-icon nav-mobile-toggle"
            aria-label={open === 'mobile' ? 'Close navigation' : 'Open navigation'}
            aria-expanded={open === 'mobile'}
            aria-controls="nav-mobile-menu"
            onClick={() => {
              setMobileCategories(false);
              setOpen(open === 'mobile' ? null : 'mobile');
            }}
          >
            {open === 'mobile' ? <X size={23} /> : <Menu size={23} />}
          </button>
        </div>
        {shopping && (
          <div className="nav-commerce">
            <div className="nav-commerce-links">
              <CategoryNavigation
                expanded={open === 'categories'}
                onToggle={() => setOpen(open === 'categories' ? null : 'categories')}
                onHoverChange={(visible) =>
                  setOpen((current) =>
                    visible ? 'categories' : current === 'categories' ? null : current,
                  )
                }
                onSelect={() => setOpen(null)}
              />
              <Link href="/shop?discount=1" className="nav-link" onClick={() => setOpen(null)}>
                <Tag size={17} aria-hidden="true" /> Offers
              </Link>
              <Link href="/#smart-title" className="nav-link" onClick={() => setOpen(null)}>
                <ShoppingBasket size={17} aria-hidden="true" /> Smart Basket
              </Link>
            </div>
            <NavbarSearch
              blocked={open !== null}
              onOpenChange={(visible) => {
                setSearchOpen(visible);
                if (visible) setOpen(null);
              }}
              onSelect={(destination, protectedRoute) => {
                setOpen(null);
                if (protectedRoute && !user && !error) openAuth(destination);
                else router.push(destination);
              }}
              pending={isPending}
            />
          </div>
        )}
        <div className="nav-mobile-panel" id="nav-mobile-menu" hidden={open !== 'mobile'}>
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="nav-link"
              aria-current={active(href) ? 'page' : undefined}
              onClick={() => setOpen(null)}
            >
              {label}
            </Link>
          ))}
          {shopping && (
            <div className="nav-mobile-commerce">
              <CategoryNavigation
                mobile
                expanded={open === 'mobile' && mobileCategories}
                onToggle={() => setMobileCategories((v) => !v)}
                onSelect={() => {
                  setMobileCategories(false);
                  setOpen(null);
                }}
              />
              <Link href="/shop?discount=1" className="nav-link" onClick={() => setOpen(null)}>
                Offers
              </Link>
              <Link href="/#smart-title" className="nav-link" onClick={() => setOpen(null)}>
                Smart Basket
              </Link>
            </div>
          )}
          {!isPending &&
            (user ? (
              account
            ) : (
              <div className="nav-mobile-auth">
                <AuthNavLink
                  href="/login"
                  className="button button-outline"
                  onClick={() => setOpen(null)}
                >
                  Login
                </AuthNavLink>
                <AuthNavLink
                  href="/register"
                  className="button button-accent"
                  onClick={() => setOpen(null)}
                >
                  Register
                </AuthNavLink>
              </div>
            ))}
        </div>
      </nav>
    </header>
  );
}

function NavbarSearch({
  onOpenChange,
  onSelect,
  pending,
  blocked,
}: {
  onOpenChange: (open: boolean) => void;
  onSelect: (destination: string, protectedRoute: boolean) => void;
  pending: boolean;
  blocked: boolean;
}) {
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [result, setResult] = useState<{ query: string; rows: Product[]; error: boolean } | null>(
    null,
  );
  const [selected, setSelected] = useState(-1);
  const [attempt, setAttempt] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const term = query.trim();
  const current = result?.query === term ? result : null;
  const rows = current?.rows ?? [];
  const visible = expanded && !blocked && term.length > 0;
  function close() {
    setExpanded(false);
    onOpenChange(false);
    setSelected(-1);
  }
  function all() {
    close();
    onSelect(term ? `/shop?search=${encodeURIComponent(term)}` : '/shop', false);
  }
  function choose(product: Product) {
    if (pending) return;
    close();
    onSelect(`/shop/${encodeURIComponent(product._id)}`, true);
  }
  useEffect(() => {
    if (!expanded || !term) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void requestData<{ rows: Product[] }>(`/api/market?search=${encodeURIComponent(term)}`, {
        signal: controller.signal,
      })
        .then((data) => {
          if (!controller.signal.aborted)
            setResult({ query: term, rows: data.rows.slice(0, 6), error: false });
        })
        .catch(() => {
          if (!controller.signal.aborted) setResult({ query: term, rows: [], error: true });
        });
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [expanded, term, attempt]);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        input.current?.focus();
      }
    };
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) {
        setExpanded(false);
        onOpenChange(false);
        setSelected(-1);
      }
    };
    window.addEventListener('keydown', shortcut);
    document.addEventListener('pointerdown', outside);
    return () => {
      window.removeEventListener('keydown', shortcut);
      document.removeEventListener('pointerdown', outside);
    };
  }, [onOpenChange]);
  return (
    <div
      ref={root}
      className="nav-search-wrap"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <form
        className="nav-search"
        role="search"
        aria-label="Product search"
        onSubmit={(event) => {
          event.preventDefault();
          if (visible && selected >= 0 && rows[selected]) choose(rows[selected]);
          else all();
        }}
      >
        <input
          ref={input}
          name="search"
          type="search"
          autoComplete="off"
          placeholder="Search groceries..."
          aria-label="Search groceries"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={visible}
          aria-controls="nav-search-results"
          aria-activedescendant={visible && rows[selected] ? `nav-result-${selected}` : undefined}
          value={query}
          onFocus={() => {
            setExpanded(true);
            onOpenChange(true);
          }}
          onChange={(event) => {
            setQuery(event.target.value);
            setSelected(-1);
            setExpanded(true);
            onOpenChange(true);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.stopPropagation();
              close();
            } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              setExpanded(true);
              onOpenChange(true);
              if (rows.length)
                setSelected((i) =>
                  event.key === 'ArrowDown'
                    ? (i + 1) % rows.length
                    : i <= 0
                      ? rows.length - 1
                      : i - 1,
                );
            }
          }}
        />
        {query && (
          <button
            type="button"
            className="nav-icon nav-search-clear"
            aria-label="Clear search"
            onClick={() => {
              setQuery('');
              setSelected(-1);
              input.current?.focus();
            }}
          >
            <X size={16} />
          </button>
        )}
        <button type="submit" className="nav-icon" aria-label="Search">
          <Search size={19} />
        </button>
      </form>
      <div className="nav-search-panel" hidden={!visible}>
        <div
          role="status"
          className={`nav-search-status${current?.error ? ' nav-recovery-message' : ''}`}
        >
          {!current
            ? 'Searching groceries…'
            : current.error
              ? 'Unable to load suggestions.'
              : rows.length
                ? 'Matching products'
                : 'No matching products.'}
        </div>
        <div id="nav-search-results" role="listbox" aria-label="Matching products">
          {rows.map((product, index) => (
            <div
              key={product._id}
              id={`nav-result-${index}`}
              role="option"
              aria-selected={selected === index}
              className="nav-search-result"
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => choose(product)}
            >
              <SearchThumbnail product={product} />
              <span className="nav-result-copy">
                <strong>{product.name}</strong>
                <small>
                  {product.unit} · {product.stock > 0 ? 'In stock' : 'Out of stock'}
                </small>
              </span>
              <span className="nav-result-price">
                {money(salePrice(product))}
                {product.discount > 0 && <del>{money(product.price)}</del>}
              </span>
            </div>
          ))}
        </div>
        {current?.error && (
          <button
            type="button"
            className="button button-outline"
            onClick={() => {
              setResult(null);
              setAttempt((a) => a + 1);
            }}
          >
            Try again
          </button>
        )}
        <button type="button" className="button button-accent nav-search-all" onClick={all}>
          View all results
        </button>
      </div>
    </div>
  );
}
function SearchThumbnail({ product }: { product: Product }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="nav-result-image">
      {product.image && !failed ? (
        <Image
          src={product.image}
          alt=""
          width={44}
          height={44}
          unoptimized
          onError={() => setFailed(true)}
        />
      ) : (
        <ShoppingBasket size={20} />
      )}
    </span>
  );
}

function CategoryNavigation({
  expanded,
  onToggle,
  onSelect,
  onHoverChange,
  mobile = false,
}: {
  expanded: boolean;
  onToggle: () => void;
  onSelect: () => void;
  onHoverChange?: (visible: boolean) => void;
  mobile?: boolean;
}) {
  const [categories, setCategories] = useState<{ name: string; icon?: string | null }[] | null>(
    null,
  );
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelClose = () => {
    if (closeTimer.current !== null) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };
  useEffect(
    () => () => {
      if (closeTimer.current !== null) clearTimeout(closeTimer.current);
    },
    [],
  );
  const id = mobile ? 'nav-mobile-categories' : 'nav-desktop-categories';
  useEffect(() => {
    if (!expanded) return;
    const controller = new AbortController();
    void requestData<{ name: string; icon?: string | null }[]>('/api/categories', {
      signal: controller.signal,
    })
      .then((rows) => {
        if (!controller.signal.aborted) {
          setCategories(rows);
          setFailed(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [expanded, attempt]);
  const selected =
    expanded && typeof window !== 'undefined' && window.location.pathname === '/shop'
      ? (new URLSearchParams(window.location.search).get('category') ?? '')
      : null;
  return (
    <div
      ref={root}
      className={mobile ? 'nav-category-mobile' : 'dropdown nav-category-desktop'}
      onPointerEnter={(event) => {
        if (mobile || event.pointerType !== 'mouse') return;
        cancelClose();
        onHoverChange?.(true);
      }}
      onPointerLeave={(event) => {
        if (mobile || event.pointerType !== 'mouse') return;
        cancelClose();
        closeTimer.current = setTimeout(() => {
          if (!root.current?.querySelector(':focus-visible')) onHoverChange?.(false);
        }, 180);
      }}
      onBlur={(event) => {
        if (!mobile && expanded && !event.currentTarget.contains(event.relatedTarget)) {
          cancelClose();
          onHoverChange?.(false);
        }
      }}
      onKeyDown={(event) => {
        if (!expanded) return;
        if (event.key === 'Escape') {
          event.stopPropagation();
          cancelClose();
          trigger.current?.focus();
          onToggle();
        }
        if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
          const items = Array.from(
            root.current?.querySelectorAll<HTMLAnchorElement>('a.dropdown-option') ?? [],
          );
          if (!items.length) return;
          event.preventDefault();
          const index = items.indexOf(document.activeElement as HTMLAnchorElement);
          const next =
            event.key === 'Home'
              ? 0
              : event.key === 'End'
                ? items.length - 1
                : event.key === 'ArrowDown'
                  ? (index + 1) % items.length
                  : index <= 0
                    ? items.length - 1
                    : index - 1;
          items[next]?.focus();
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        className="nav-link nav-category-trigger"
        aria-expanded={expanded}
        aria-controls={id}
        onClick={(event) => {
          cancelClose();
          if (
            !mobile &&
            event.detail > 0 &&
            window.matchMedia('(hover: hover) and (pointer: fine)').matches
          ) {
            onHoverChange?.(true);
          } else onToggle();
        }}
      >
        {!mobile && <LayoutGrid size={17} aria-hidden="true" />} Categories{' '}
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      <div
        id={id}
        className={mobile ? 'nav-category-inline' : 'dropdown-menu nav-category-menu'}
        hidden={!expanded}
      >
        <div className="nav-category-label nav-category-heading">Shop by category</div>
        <div className="nav-category-grid">
          <Link
            className="dropdown-option"
            href="/shop"
            onClick={onSelect}
            aria-current={selected === '' ? 'page' : undefined}
          >
            <CategoryIcon category="" />
            <span>All products</span>
            {selected === '' && <Check className="nav-category-check" size={16} />}
          </Link>
          {failed ? (
            <div className="nav-category-label nav-recovery-message" role="alert">
              Unable to load categories.{' '}
              <button
                type="button"
                className="button button-outline"
                onClick={() => {
                  setFailed(false);
                  setAttempt((n) => n + 1);
                }}
              >
                Try again
              </button>
            </div>
          ) : categories === null ? (
            <div className="nav-category-label" role="status">
              Loading categories…
            </div>
          ) : categories.length === 0 ? (
            <div className="nav-category-label">No categories available.</div>
          ) : (
            categories.map(({ name, icon }) => (
              <Link
                key={name}
                className="dropdown-option"
                href={`/shop?category=${encodeURIComponent(name)}`}
                onClick={onSelect}
                aria-current={selected === name ? 'page' : undefined}
              >
                <CategoryIcon category={name} icon={icon} />
                <span>{name}</span>
                {selected === name && <Check className="nav-category-check" size={16} />}
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
