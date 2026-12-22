'use client';
import { useEffect, useState } from 'react';
import {
  UsersRound,
  Store,
  UserRound,
  Package,
  ShoppingBag,
  Clock,
  Truck,
  Wallet,
  RefreshCw,
} from 'lucide-react';
import { requestData, money } from '@/lib/catalogue';
import { Button } from '../button';
import { WorkspaceTile } from './shell';

type Stats = {
  customers: number;
  managers: number;
  stores: number;
  products: number;
  orders: number;
  pending: number;
  delivered: number;
  revenue: number;
};
const metrics = [
  { key: 'revenue', label: 'Total revenue', icon: Wallet, note: 'Successful payments', hero: true },
  { key: 'customers', label: 'Total customers', icon: UsersRound, note: 'Registered customers' },
  { key: 'managers', label: 'Total store managers', icon: UserRound, note: 'Registered managers' },
  { key: 'stores', label: 'Total stores', icon: Store, note: 'Stores represented in catalogue' },
  { key: 'products', label: 'Total products', icon: Package, note: 'Catalogue products' },
  { key: 'orders', label: 'Total orders', icon: ShoppingBag, note: 'Recorded orders' },
  { key: 'pending', label: 'Pending orders', icon: Clock, note: 'Awaiting processing' },
  { key: 'delivered', label: 'Delivered orders', icon: Truck, note: 'Completed deliveries' },
] as const;
export function AdminOverview() {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<Stats | 'error' | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    requestData<Stats>('/api/admin/overview', { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setResult(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult('error');
      });
    return () => controller.abort();
  }, [revision]);
  function refresh() {
    setResult(null);
    setRevision((value) => value + 1);
  }
  const data = result && result !== 'error' ? result : null;
  const distribution = data
    ? [
        { label: 'Pending', value: data.pending },
        { label: 'Delivered', value: data.delivered },
        { label: 'Other', value: Math.max(0, data.orders - data.pending - data.delivered) },
      ]
    : [];
  return (
    <section
      className="admin-overview"
      aria-label="Platform statistics"
      aria-busy={result === null}
    >
      <div className="admin-overview-toolbar">
        <h2>Platform overview</h2>
        <Button variant="outline" disabled={result === null} onClick={refresh}>
          <RefreshCw size={16} /> {result === 'error' ? 'Retry' : 'Refresh'}
        </Button>
      </div>
      {result === 'error' && <p role="alert">Unable to load overview. Please retry.</p>}
      <div className="admin-metrics">
        {metrics.map(({ key, label, icon: Icon, note }) => (
          <WorkspaceTile key={key} title={label} hero={key === 'revenue'}>
            <div className="workspace-stat">
              <span className="workspace-stat-icon">
                <Icon size={22} aria-hidden="true" />
              </span>
              {result === null ? (
                <span
                  className="admin-stat-skeleton"
                  role="status"
                  aria-label="Loading statistic"
                />
              ) : (
                <p className="workspace-stat-value">
                  {data
                    ? key === 'revenue'
                      ? money(data[key])
                      : data[key].toLocaleString('en-BD')
                    : '—'}
                </p>
              )}
              <p className="admin-stat-note">{note}</p>
            </div>
          </WorkspaceTile>
        ))}
      </div>
      <WorkspaceTile title="Order distribution">
        {data ? (
          data.orders === 0 ? (
            <p className="muted-text">No orders recorded yet.</p>
          ) : (
            <div className="admin-distribution">
              {distribution.map(({ label, value }) => (
                <div key={label} className="admin-chart-row">
                  <div>
                    <span>{label}</span>
                    <span>{value.toLocaleString('en-BD')}</span>
                  </div>
                  <div className="admin-chart-track">
                    <span style={{ width: `${(value / data.orders) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <p className="muted-text">
            {result === null ? 'Loading order distribution…' : 'Order distribution unavailable.'}
          </p>
        )}
      </WorkspaceTile>
    </section>
  );
}
