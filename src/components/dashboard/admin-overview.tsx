'use client';
import { FailureState } from '@/components/failure-state';
import { ChartSkeleton } from '@/components/loading';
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
import { orderDistribution, type StatusCount } from './order-status';

type Stats = {
  statusCounts: StatusCount[];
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
  const [error, setError] = useState('');
  const [result, setResult] = useState<Stats | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    requestData<Stats>('/api/admin/overview', { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setResult(data);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted)
          setError(cause instanceof Error ? cause.message : 'Unable to load overview.');
      });
    return () => controller.abort();
  }, [revision]);
  function refresh() {
    setError('');
    setResult(null);
    setRevision((value) => value + 1);
  }
  if (error)
    return (
      <FailureState
        error={error}
        title="Unable to load platform overview."
        retry={() => {
          setError('');
          setResult(null);
          setRevision((v) => v + 1);
        }}
      />
    );
  const data = result;
  const distribution = data ? orderDistribution(data.statusCounts) : [];
  return (
    <section
      className="admin-overview"
      aria-label="Platform statistics"
      aria-busy={result === null}
    >
      <div className="admin-overview-toolbar">
        <h2>Platform overview</h2>
        <Button variant="outline" disabled={result === null} onClick={refresh}>
          <RefreshCw size={16} /> Refresh
        </Button>
      </div>
      <div className="admin-metrics">
        {metrics.map(({ key, label, icon: Icon, note }) => (
          <WorkspaceTile key={key} title={label} hero={key === 'revenue'}>
            <div className="workspace-stat">
              <span className="workspace-stat-icon">
                <Icon size={22} aria-hidden="true" />
              </span>
              {result === null ? (
                <span
                  className="admin-stat-skeleton nitya-skeleton"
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
              {distribution.map(({ label, value, color }) => (
                <div key={label} className="admin-chart-row">
                  <div>
                    <span>{label}</span>
                    <span>{value.toLocaleString('en-BD')}</span>
                  </div>
                  <div className="admin-chart-track">
                    <span style={{ width: `${(value / data.orders) * 100}%`, background: color }} />
                  </div>
                </div>
              ))}
            </div>
          )
        ) : result === null ? (
          <ChartSkeleton />
        ) : (
          <p className="muted-text">Order distribution unavailable.</p>
        )}
      </WorkspaceTile>
    </section>
  );
}
