'use client';
import { type ReactNode } from 'react';
import Link from 'next/link';
import { IntelligentCart } from '../grocery-assistant';
import {
  CreditCard,
  Shapes,
  ShoppingBag,
  Store,
  PackagePlus,
  LayoutGrid,
  UserRound,
  ShoppingCart,
  UsersRound,
  ReceiptText,
} from 'lucide-react';
export function DashboardShell({
  role,
  active,
  view,
  children,
}: {
  role: string;
  active: boolean;
  view: string;
  children: ReactNode;
}) {
  const items = [
    { label: 'Overview', href: '/dashboard', icon: LayoutGrid, selected: view === 'overview' },
    ...(role === 'manager' && active
      ? [
          {
            label: 'My Store',
            href: '/dashboard?view=my-store',
            icon: Store,
            selected: view === 'my-store',
          },
          {
            label: 'Add Products',
            href: '/dashboard?view=add-products',
            icon: PackagePlus,
            selected: view === 'add-products',
          },
          {
            label: 'Manage Orders',
            href: '/dashboard?view=manage-orders',
            icon: ShoppingBag,
            selected: view === 'manage-orders',
          },
        ]
      : []),
    ...(role === 'admin' && active
      ? [
          {
            label: 'Users',
            href: '/dashboard?view=managers',
            icon: UsersRound,
            selected: view === 'managers',
          },
          {
            label: 'Transactions',
            href: '/dashboard?view=transactions',
            icon: ReceiptText,
            selected: view === 'transactions',
          },
        ]
      : []),
    ...(role === 'customer' && active
      ? [
          {
            label: 'My Cart',
            href: '/dashboard?view=cart',
            icon: ShoppingCart,
            selected: view === 'cart',
          },
          {
            label: 'Checkout',
            href: '/dashboard?view=checkout',
            icon: CreditCard,
            selected: view === 'checkout',
          },
          {
            label: 'My Orders',
            href: '/dashboard?view=my-orders',
            icon: ShoppingBag,
            selected: view === 'my-orders',
          },
        ]
      : []),
    ...((role === 'manager' || role === 'admin') && active
      ? [
          {
            label: 'Categories',
            href: '/dashboard?view=categories',
            icon: Shapes,
            selected: view === 'categories',
          },
        ]
      : []),
    {
      label: 'Profile',
      href: '/dashboard?view=profile',
      icon: UserRound,
      selected: view === 'profile',
    },
  ];
  return (
    <main className="workspace">
      <aside className="workspace-dock">
        <nav
          aria-label="Workspace navigation"
          className={
            role === 'customer' && active
              ? 'workspace-customer-nav'
              : role === 'manager' && active
                ? 'workspace-manager-nav'
                : undefined
          }
        >
          {items.map(({ label, href, icon: Icon, selected }) => (
            <Link
              key={href}
              href={href}
              onClick={(event) => {
                if (
                  event.defaultPrevented ||
                  event.button !== 0 ||
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.altKey
                )
                  return;
                event.preventDefault();
                if (!selected) {
                  window.history.pushState(null, '', href);
                  window.scrollTo({ top: 0, behavior: 'instant' });
                }
              }}
              title={label}
              aria-label={label}
              aria-current={selected ? 'page' : undefined}
            >
              <span className="workspace-dock-icon" aria-hidden="true">
                <Icon size={22} />
              </span>
              <span>{label}</span>
            </Link>
          ))}
          {role === 'customer' && active && (
            <button
              type="button"
              className="workspace-assistant-trigger"
              aria-haspopup="dialog"
              title="Ask AI grocery assistant"
              onClick={() => window.dispatchEvent(new Event('nitya:open-assistant'))}
            >
              <span className="workspace-dock-icon" aria-hidden="true">
                <IntelligentCart size={24} />
              </span>
              <span>Ask AI</span>
            </button>
          )}
        </nav>
      </aside>
      <div className="workspace-content">{children}</div>
    </main>
  );
}
export function WorkspaceTile({
  title,
  hero = false,
  children,
}: {
  title: string;
  hero?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="workspace-tile" data-hero={hero}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}
