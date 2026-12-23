'use client';
import { EmptyState } from '@/components/empty-state';
import { RecordSkeleton } from '@/components/loading';
import { useEffect, useState } from 'react';
import { Button } from '../button';
import { Dropdown } from '../dropdown';
import { money, requestData } from '@/lib/catalogue';
type Filter = 'all' | 'paid' | 'unpaid';
type Transaction = {
  id: string;
  transactionId: string;
  orderNumber?: string;
  customerName?: string;
  amount?: number;
  status?: string;
};
export function AdminTransactions() {
  const [filter, setFilter] = useState<Filter>('all');
  const [rows, setRows] = useState<Transaction[] | null>(null);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    requestData<Transaction[]>('/api/admin/transactions?status=' + filter, {
      signal: controller.signal,
    })
      .then((data) => {
        if (!controller.signal.aborted) setRows(data);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted)
          setError(cause instanceof Error ? cause.message : 'Unable to load transactions.');
      });
    return () => controller.abort();
  }, [filter, revision]);
  function refresh() {
    setRows(null);
    setError('');
    setRevision((v) => v + 1);
  }
  return (
    <section className="manager-directory">
      <header className="workspace-heading">
        <p className="muted-text">Administration</p>
        <h1>Transactions.</h1>
        <p className="muted-text">View payment records.</p>
      </header>
      <div className="admin-overview-toolbar">
        <Dropdown<Filter>
          label="Payment status"
          value={filter}
          options={[
            { value: 'all', label: 'All payments' },
            { value: 'paid', label: 'Paid' },
            { value: 'unpaid', label: 'Unpaid' },
          ]}
          onChange={(value) => {
            if (value !== filter) {
              setRows(null);
              setError('');
              setFilter(value);
            }
          }}
        />
        <Button variant="outline" onClick={refresh}>
          Refresh
        </Button>
      </div>
      <div className="workspace-tile manager-list" aria-busy={!rows && !error}>
        {error ? (
          <div role="alert">
            <p>{error}</p>
            <Button variant="outline" onClick={refresh}>
              Retry
            </Button>
          </div>
        ) : !rows ? (
          <RecordSkeleton label="Loading transactions" />
        ) : rows.length === 0 ? (
          <EmptyState
            kind="payments"
            title={filter === 'all' ? 'No payment transactions yet.' : 'No matching transactions.'}
            description={
              filter === 'all'
                ? 'Payment records will appear here when orders are placed.'
                : 'No transactions match the selected payment status.'
            }
          >
            {filter !== 'all' && (
              <Button
                variant="outline"
                onClick={() => {
                  setRows(null);
                  setError('');
                  setFilter('all');
                }}
              >
                Clear filter
              </Button>
            )}
          </EmptyState>
        ) : (
          <>
            <div className="transaction-row transaction-head">
              <span>Transaction ID</span>
              <span>Order number</span>
              <span>Customer</span>
              <span>Amount</span>
              <span>Payment status</span>
            </div>
            {rows.map((row) => (
              <div className="transaction-row" key={row.id}>
                <div>
                  <small>Transaction ID</small>
                  <span>{row.transactionId}</span>
                </div>
                <div>
                  <small>Order number</small>
                  <span>{row.orderNumber ?? '—'}</span>
                </div>
                <div>
                  <small>Customer</small>
                  <span>{row.customerName ?? '—'}</span>
                </div>
                <div>
                  <small>Amount</small>
                  <span>{typeof row.amount === 'number' ? money(row.amount) : '—'}</span>
                </div>
                <div>
                  <small>Payment status</small>
                  <span className="manager-status" data-active={row.status === 'paid'}>
                    {row.status === 'paid'
                      ? 'Paid'
                      : row.status === 'unpaid'
                        ? 'Unpaid'
                        : (row.status ?? 'Unknown')}
                  </span>
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </section>
  );
}
