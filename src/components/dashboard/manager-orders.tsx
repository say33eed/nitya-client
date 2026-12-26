'use client';
import { FailureState } from '@/components/failure-state';
import { EmptyState } from '@/components/empty-state';
import { RecordSkeleton } from '@/components/loading';
import { notify } from '@/components/toast';
import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '../button';
import { ConfirmationDialog } from './confirmation-dialog';
import { Dropdown } from '../dropdown';
import { money, requestData } from '@/lib/catalogue';
import './manager-orders.css';
type Order = {
  id: string;
  orderNumber: string;
  customerName: string;
  createdAt: string;
  totalAmount: number;
  paymentStatus: string;
  paymentMethod: string;
  status: string;
};
const next: Record<string, string[]> = {
  pending: ['confirmed', 'processing', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['ready_for_delivery', 'cancelled'],
  ready_for_delivery: ['out_for_delivery', 'cancelled'],
  out_for_delivery: ['delivered'],
};
const label = (value: string) =>
  value.replaceAll('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
export function ManagerOrders() {
  const [rows, setRows] = useState<Order[] | null>(null);
  const [revision, setRevision] = useState(0);
  const [error, setErrorState] = useState('');
  const setError = useCallback((message: string) => {
    setErrorState(message);
  }, []);
  const setNotice = useCallback((message: string) => {
    if (message) notify('success', message);
  }, []);
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    requestData<Order[]>('/api/manager/orders', { signal: controller.signal })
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
    setChoices({});
    setConfirm(null);
    setRevision((n) => n + 1);
  }
  async function update() {
    if (!confirm || busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await requestData(`/api/manager/orders/${encodeURIComponent(confirm.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ previous: confirm.status, status: choices[confirm.id] }),
      });
      setNotice('Order status updated successfully.');
      refresh();
    } catch (e) {
      notify('error', e instanceof Error ? e.message : 'Unable to update order.');
      setConfirm(null);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <header className="workspace-heading">
        <h1>Manage orders.</h1>
        <p className="muted-text">Manage incoming orders from your store.</p>
      </header>
      <div className="manager-orders-toolbar">
        <span>{rows ? rows.length : '—'} orders</span>
        <Button variant="outline" disabled={busy} onClick={refresh}>
          <RefreshCw size={16} /> Refresh
        </Button>
      </div>
      {error && (
        <FailureState
          error={error}
          title="Unable to load incoming orders."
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
          title="No incoming orders yet."
          description="Orders from customers of your store will appear here."
        />
      )}
      {!!rows?.length && (
        <div className="manager-orders-panel">
          <table className="manager-orders-table">
            <thead>
              <tr>
                {[
                  'Order number',
                  'Customer',
                  'Order date',
                  'Total amount',
                  'Payment status',
                  'Order status',
                  'Update status',
                ].map((h) => (
                  <th key={h} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((order) => {
                const options = (next[order.status] ?? []).filter(
                  (s) =>
                    s !== 'cancelled' ||
                    (order.paymentStatus === 'unpaid' && order.paymentMethod === 'cod'),
                );
                const selected = choices[order.id] ?? '';
                return (
                  <tr key={order.id}>
                    <td data-label="Order number">{order.orderNumber}</td>
                    <td data-label="Customer">{order.customerName}</td>
                    <td data-label="Order date">
                      {new Date(order.createdAt).toLocaleDateString('en-GB')}
                    </td>
                    <td data-label="Total amount">{money(order.totalAmount)}</td>
                    <td data-label="Payment status">{label(order.paymentStatus)}</td>
                    <td data-label="Order status">{label(order.status)}</td>
                    <td data-label="Update status">
                      {options.length ? (
                        <div className="manager-orders-actions">
                          <Dropdown
                            label={`Status for ${order.orderNumber}`}
                            value={selected}
                            placeholder="Select status"
                            options={options.map((value) => ({ value, label: label(value) }))}
                            onChange={(value) =>
                              setChoices((old) => ({ ...old, [order.id]: value }))
                            }
                            disabled={busy || !!confirm}
                          />
                          <Button
                            size="sm"
                            disabled={!selected || busy || !!confirm}
                            onClick={() => setConfirm(order)}
                          >
                            Update
                          </Button>
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {confirm && (
        <ConfirmationDialog
          label="Confirm order status"
          busy={busy}
          onClose={() => setConfirm(null)}
        >
          <p>
            Update {confirm.orderNumber} to {label(choices[confirm.id] ?? '')}?
            {choices[confirm.id] === 'delivered' &&
              confirm.paymentStatus === 'unpaid' &&
              confirm.paymentMethod === 'cod' &&
              ' Confirm that cash payment has been collected.'}
          </p>
          <div className="manager-orders-actions">
            <Button loading={busy} onClick={() => void update()}>
              Confirm
            </Button>
            <Button variant="outline" disabled={busy} onClick={() => setConfirm(null)}>
              Cancel
            </Button>
          </div>
        </ConfirmationDialog>
      )}
    </>
  );
}
