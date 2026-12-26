'use client';
import { FailureState } from '@/components/failure-state';
import { EmptyState } from '@/components/empty-state';
import { RecordSkeleton } from '@/components/loading';
import { notify } from '@/components/toast';
import { useCallback, useEffect, useState } from 'react';
import { Download, RefreshCw, PackageCheck, CheckCircle2, Circle } from 'lucide-react';
import { Button } from '../button';
import { ConfirmationDialog } from './confirmation-dialog';
import { money, requestData } from '@/lib/catalogue';
import './manager-orders.css';
import './order-tracking.css';
type Order = {
  id: string;
  orderNumber: string;
  storeName: string;
  createdAt: string;
  totalAmount: number;
  paymentStatus: string;
  paymentMethod: string;
  status: string;
  updatedAt?: string;
  statusHistory?: { status: string; at: string }[];
};
const label = (value: string) =>
  value.replaceAll('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
export function CustomerOrders() {
  const [rows, setRows] = useState<Order[] | null>(null);
  const [revision, setRevision] = useState(0);
  const [error, setErrorState] = useState('');
  const setError = useCallback((message: string) => {
    setErrorState(message);
  }, []);
  const setNotice = useCallback((message: string) => {
    if (message) notify('success', message);
  }, []);
  const [tracking, setTracking] = useState<Order | null>(null);
  const [confirm, setConfirm] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);
  async function download(order: Order) {
    if (downloading) return;
    setDownloading(order.id);
    try {
      const response = await fetch(`/api/customer/orders/${encodeURIComponent(order.id)}/invoice`, {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      if (!response.ok || !response.headers.get('content-type')?.includes('application/pdf')) {
        throw new Error('Unable to download invoice. Please try again.');
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = `nitya-${order.orderNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (error) {
      notify('error', error instanceof Error ? error.message : 'Unable to download invoice.');
    } finally {
      setDownloading(null);
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    requestData<Order[]>('/api/customer/orders', { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setRows(data);
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          setError(e instanceof Error ? e.message : 'Unable to load orders.');
      });
    return () => controller.abort();
  }, [revision, setError]);
  function refresh() {
    setRows(null);
    setError('');
    setConfirm(null);
    setRevision((n) => n + 1);
  }
  async function cancel() {
    if (!confirm || busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await requestData(`/api/customer/orders/${encodeURIComponent(confirm.id)}/cancel`, {
        method: 'PATCH',
      });
      setNotice('Order cancelled successfully.');
      refresh();
    } catch (e) {
      notify('error', e instanceof Error ? e.message : 'Unable to cancel order.');
      setConfirm(null);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <header className="workspace-heading">
        <h1>My orders.</h1>
        <p className="muted-text">Track and manage your purchases.</p>
      </header>
      <div className="manager-orders-toolbar">
        <span>{rows ? `${rows.length} orders` : 'Orders'}</span>
        <Button variant="outline" disabled={busy} onClick={refresh}>
          <RefreshCw size={16} /> Refresh
        </Button>
      </div>
      {error && (
        <FailureState
          error={error}
          title="Unable to load your orders."
          busy={busy}
          retry={refresh}
        />
      )}
      {!rows && !error && (
        <div className="manager-orders-panel" aria-busy="true">
          <RecordSkeleton label="Loading orders" />
        </div>
      )}
      {!error && rows?.length === 0 && (
        <EmptyState
          kind="orders"
          title="No orders yet."
          description="Your placed orders will appear here."
          href="/shop"
          actionLabel="Explore market"
        />
      )}
      {!!rows?.length && (
        <div className="manager-orders-panel">
          <table className="manager-orders-table">
            <thead>
              <tr>
                {[
                  'Order number',
                  'Store',
                  'Order date',
                  'Total amount',
                  'Payment status',
                  'Order status',
                  'Action',
                ].map((h) => (
                  <th key={h} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((order) => (
                <tr key={order.id}>
                  <td data-label="Order number">{order.orderNumber}</td>
                  <td data-label="Store">{order.storeName}</td>
                  <td data-label="Order date">
                    {new Date(order.createdAt).toLocaleDateString('en-GB')}
                  </td>
                  <td data-label="Total amount">{money(order.totalAmount)}</td>
                  <td data-label="Payment status">{label(order.paymentStatus)}</td>
                  <td data-label="Order status">{label(order.status)}</td>
                  <td data-label="Action">
                    <div className="manager-orders-actions">
                      <Button variant="outline" size="sm" onClick={() => setTracking(order)}>
                        <PackageCheck size={16} /> Track
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        loading={downloading === order.id}
                        disabled={!!downloading}
                        onClick={() => void download(order)}
                      >
                        <Download size={16} /> Invoice
                      </Button>
                      {order.status === 'pending' &&
                      order.paymentStatus === 'unpaid' &&
                      order.paymentMethod === 'cod' ? (
                        <Button
                          variant="destructive"
                          size="sm"
                          disabled={busy || !!confirm}
                          onClick={() => setConfirm(order)}
                        >
                          Cancel order
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {tracking && <OrderTimeline order={tracking} onClose={() => setTracking(null)} />}
      {confirm && (
        <ConfirmationDialog
          label="Confirm cancellation"
          busy={busy}
          onClose={() => setConfirm(null)}
        >
          <p>Cancel {confirm.orderNumber}? This cannot be undone.</p>
          <div className="manager-orders-actions">
            <Button variant="destructive" loading={busy} onClick={() => void cancel()}>
              Confirm cancellation
            </Button>
            <Button variant="outline" disabled={busy} onClick={() => setConfirm(null)}>
              Keep order
            </Button>
          </div>
        </ConfirmationDialog>
      )}
    </>
  );
}

const stages = [
  'pending',
  'confirmed',
  'processing',
  'ready_for_delivery',
  'out_for_delivery',
  'delivered',
];
function OrderTimeline({ order, onClose }: { order: Order; onClose: () => void }) {
  const history = order.statusHistory ?? [];
  const cancelled = order.status === 'cancelled';
  const current = stages.indexOf(order.status);
  const visible = cancelled
    ? [
        ...stages.filter(
          (stage) => stage === 'pending' || history.some((event) => event.status === stage),
        ),
        'cancelled',
      ]
    : stages;
  return (
    <ConfirmationDialog label="Track order" busy={false} onClose={onClose}>
      <div className="order-tracking">
        <h2>Track your order.</h2>
        <p className="muted-text">
          {order.orderNumber} · {order.storeName}
        </p>
        <p>
          Payment: {label(order.paymentStatus)} · {money(order.totalAmount)}
        </p>
        <ol className="order-tracking-list">
          {visible.map((stage) => {
            const at =
              history.find((event) => event.status === stage)?.at ??
              (stage === 'pending' ? order.createdAt : undefined);
            const active = stage === order.status;
            const recorded = !!at;
            const upcoming = !cancelled && stages.indexOf(stage) > current && current >= 0;
            return (
              <li key={stage} aria-current={active ? 'step' : undefined}>
                <span className={active ? 'tracking-active' : ''}>
                  {active ? (
                    <PackageCheck size={20} />
                  ) : recorded ? (
                    <CheckCircle2 size={20} />
                  ) : (
                    <Circle size={20} />
                  )}
                </span>
                <div>
                  <strong>{stage === 'pending' ? 'Order placed' : label(stage)}</strong>
                  <p className="muted-text">
                    {at
                      ? new Date(at).toLocaleString('en-GB', {
                          timeZone: 'Asia/Dhaka',
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        }) + ' (BD time)'
                      : upcoming
                        ? 'Upcoming'
                        : 'No recorded timestamp'}
                    {active ? ' · Current status' : ''}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
        <p className="muted-text">
          Only recorded events have timestamps. Some stages may be skipped or unavailable for older
          orders. Refresh My orders for updates.
        </p>
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
      </div>
    </ConfirmationDialog>
  );
}
