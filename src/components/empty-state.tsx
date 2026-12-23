import Link from 'next/link';
import {
  ArrowRight,
  Package,
  ShoppingBag,
  SearchX,
  ReceiptText,
  LayoutGrid,
  BadgePercent,
} from 'lucide-react';
import type { ReactNode } from 'react';
import styles from './empty-state.module.css';

const icons = {
  products: Package,
  cart: ShoppingBag,
  search: SearchX,
  orders: Package,
  payments: ReceiptText,
  categories: LayoutGrid,
  offers: BadgePercent,
};

export function EmptyState({
  kind,
  title,
  description,
  href,
  actionLabel,
  children,
}: {
  kind: keyof typeof icons;
  title: string;
  description: string;
  href?: string;
  actionLabel?: string;
  children?: ReactNode;
}) {
  const Icon = icons[kind];
  return (
    <div className={styles.state}>
      <div className={styles.icon} data-accent={kind === 'cart'}>
        <Icon size={28} aria-hidden="true" />
      </div>
      <div className={styles.copy}>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {href && actionLabel && (
        <Link href={href} className="button button-primary button-md">
          {actionLabel}
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      )}
      {children}
    </div>
  );
}
