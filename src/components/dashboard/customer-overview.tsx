'use client';
import { useEffect, useState } from 'react';
import { ShoppingBag, Clock, PackageCheck, PackageX, RefreshCw, Package } from 'lucide-react';
import { requestData, money } from '@/lib/catalogue';
import { Button } from '../button';
import { WorkspaceTile } from './shell';

type Stats = {
  total: number;
  pending: number;
  completed: number;
  cancelled: number;
  recent: { id: string; orderNumber: string; totalAmount: number; status: string }[];
};
const metrics = [
  { key: 'total', label: 'Total orders', icon: ShoppingBag },
  { key: 'pending', label: 'Pending orders', icon: Clock },
  { key: 'completed', label: 'Completed orders', icon: PackageCheck },
  { key: 'cancelled', label: 'Cancelled orders', icon: PackageX },
] as const;
export function CustomerOverview() {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<Stats | 'error' | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    requestData<Stats>('/api/customer/overview', { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setResult(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult('error');
      });
    return () => controller.abort();
  }, [revision]);
  const data = result && result !== 'error' ? result : null;
  const distribution = data
    ? [
        { label: 'Completed', value: data.completed, color: '#65a30d' },
        { label: 'Pending', value: data.pending, color: '#eab308' },
        { label: 'Cancelled', value: data.cancelled, color: '#ef4444' },
      ]
    : [];
  return (
    <section
      className="admin-overview"
      aria-label="Customer statistics"
      aria-busy={result === null}
    >
      <div className="admin-overview-toolbar">
        <h2>Your overview</h2>
        <Button
          variant="outline"
          disabled={result === null}
          onClick={() => {
            setResult(null);
            setRevision((v) => v + 1);
          }}
        >
          <RefreshCw size={16} /> {result === 'error' ? 'Retry' : 'Refresh'}
        </Button>
      </div>
      {result === 'error' && <p role="alert">Unable to load overview. Please retry.</p>}
      <div className="admin-metrics customer-metrics">
        {metrics.map(({ key, label, icon: Icon }) => (
          <WorkspaceTile key={key} title={label} hero={key === 'total'}>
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
                  {data ? data[key].toLocaleString('en-BD') : '—'}
                </p>
              )}
            </div>
          </WorkspaceTile>
        ))}
      </div>
      <WorkspaceTile title="Order distribution">
        {data && data.total > 0 ? (
          <>
            <div className="customer-distribution" aria-hidden="true">
              {distribution
                .filter((item) => item.value > 0)
                .map((item) => (
                  <span key={item.label} style={{ flex: item.value, background: item.color }} />
                ))}
            </div>
            <div className="customer-distribution-legend">
              {distribution.map((item) => (
                <span key={item.label}>
                  {item.label}: {item.value} ({Math.round((item.value / data.total) * 100)}%)
                </span>
              ))}
            </div>
          </>
        ) : (
          <p className="muted-text">
            {data
              ? 'No orders recorded yet.'
              : result === null
                ? 'Loading order distribution…'
                : 'Order distribution unavailable.'}
          </p>
        )}
      </WorkspaceTile>
      <WorkspaceTile title="Recent orders">
        {data ? (
          data.recent.length ? (
            <div>
              {data.recent.map((order) => (
                <div className="customer-recent-row" key={order.id}>
                  <span className="workspace-stat-icon">
                    <Package size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <strong>{order.orderNumber}</strong>
                    <p className="muted-text">{money(order.totalAmount)}</p>
                  </div>
                  <span className="manager-status customer-order-status">
                    {order.status.replaceAll('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted-text">You have not placed any orders yet.</p>
          )
        ) : (
          <p className="muted-text">
            {result === null ? 'Loading recent orders…' : 'Recent orders unavailable.'}
          </p>
        )}
      </WorkspaceTile>
    </section>
  );
}
