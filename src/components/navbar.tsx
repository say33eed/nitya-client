/* eslint-disable @next/next/no-location-assign-relative-destination -- Authentication navigation refreshes session state. */
'use client';
import { notify } from '@/components/toast';

import { useEffect, useState } from 'react';
import { ChevronDown, LogOut, Menu, ShoppingCart, UserRound, X } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { requestData, type CartItem } from '@/lib/catalogue';
import { useAuthPrompt } from './auth-prompt';
import { ThemeControl } from './theme';

export function Navbar() {
  const pathname = usePathname();
  return <Navigation key={pathname} pathname={pathname} />;
}

function Navigation({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState<'account' | 'mobile' | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const { data, isPending, error } = authClient.useSession();
  const openAuth = useAuthPrompt();
  const user = data?.user;
  const [cartCount, setCartCount] = useState(0);
  const customerId = user?.role === 'customer' ? user.id : undefined;
  useEffect(() => {
    if (!customerId) return;
    let active = true;
    const refresh = () => {
      void requestData<CartItem[]>('/api/cart')
        .then((items) => {
          if (active) setCartCount(items.reduce((sum, item) => sum + item.quantity, 0));
        })
        .catch(() => {});
    };
    refresh();
    window.addEventListener('nitya-cart-change', refresh);
    return () => {
      active = false;
      window.removeEventListener('nitya-cart-change', refresh);
    };
  }, [customerId]);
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
  const account = user && (
    <>
      <div className="nav-account-summary">
        <strong>{user.name}</strong>
        <span>{role}</span>
      </div>
      <Link
        className="dropdown-option"
        href="/dashboard?view=profile"
        onClick={() => setOpen(null)}
      >
        <UserRound size={18} /> My profile
      </Link>
      <button type="button" className="dropdown-option" disabled={signingOut} onClick={signOut}>
        <LogOut size={18} /> {signingOut ? 'Signing out…' : 'Logout'}
      </button>
    </>
  );
  return (
    <header className="nav-shell">
      <nav
        className="navbar nav-complete"
        aria-label="Main navigation"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setOpen(null);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && open) {
            e.currentTarget
              .querySelector<HTMLButtonElement>(
                open === 'mobile' ? '.nav-mobile-toggle' : '.nav-account-toggle',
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
          <Link
            href="/cart"
            className="nav-icon nav-cart"
            aria-label={`Cart, ${customerId ? cartCount : 0} products`}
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
              {customerId ? cartCount : 0}
            </span>
          </Link>
          <div className="nav-desktop-account">
            {isPending ? (
              <span
                className="nav-session-loading nitya-skeleton"
                aria-label="Loading account"
                role="status"
              />
            ) : user ? (
              <div className="dropdown">
                <button
                  type="button"
                  className="nav-icon nav-account-toggle"
                  aria-label="Account menu"
                  aria-expanded={open === 'account'}
                  aria-controls="nav-account-menu"
                  onClick={() => setOpen(open === 'account' ? null : 'account')}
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
                <Link href="/login" className="nav-link">
                  Login
                </Link>
                <Link href="/register" className="button button-accent">
                  Register
                </Link>
              </>
            )}
          </div>
          <button
            type="button"
            className="nav-icon nav-mobile-toggle"
            aria-label={open === 'mobile' ? 'Close navigation' : 'Open navigation'}
            aria-expanded={open === 'mobile'}
            aria-controls="nav-mobile-menu"
            onClick={() => setOpen(open === 'mobile' ? null : 'mobile')}
          >
            {open === 'mobile' ? <X size={23} /> : <Menu size={23} />}
          </button>
        </div>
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
          {!isPending &&
            (user ? (
              account
            ) : (
              <div className="nav-mobile-auth">
                <Link href="/login" className="button button-outline" onClick={() => setOpen(null)}>
                  Login
                </Link>
                <Link
                  href="/register"
                  className="button button-accent"
                  onClick={() => setOpen(null)}
                >
                  Register
                </Link>
              </div>
            ))}
        </div>
      </nav>
    </header>
  );
}
