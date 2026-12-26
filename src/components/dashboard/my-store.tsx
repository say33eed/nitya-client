'use client';
import { FailureState } from '@/components/failure-state';
import { EmptyState } from '@/components/empty-state';
import { RecordSkeleton } from '@/components/loading';
import { notify } from '@/components/toast';
import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '../button';
import { ConfirmationDialog } from './confirmation-dialog';
import { AddProducts, type ManagedProduct } from './add-products';
import { money, salePrice, requestData } from '@/lib/catalogue';
import './my-store.css';
export function MyStore() {
  const [rows, setRows] = useState<ManagedProduct[] | null>(null);
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState<ManagedProduct | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setErrorState] = useState('');
  const setError = useCallback((message: string) => {
    setErrorState(message);
  }, []);
  const setNotice = useCallback((message: string) => {
    if (message) notify('success', message);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    requestData<ManagedProduct[]>('/api/manager/products/list', { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setRows(data);
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          setError(e instanceof Error ? e.message : 'Unable to load products.');
      });
    return () => controller.abort();
  }, [revision, setError]);
  function refresh() {
    setRows(null);
    setError('');
    setRevision((n) => n + 1);
  }
  async function remove(id: string) {
    if (busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await requestData(`/api/manager/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
      setConfirm(null);
      setNotice('Product deleted successfully.');
      refresh();
    } catch (e) {
      notify('error', e instanceof Error ? e.message : 'Unable to delete product.');
    } finally {
      setBusy(false);
    }
  }
  if (editing)
    return (
      <AddProducts
        key={editing._id}
        product={editing}
        onCancel={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          setNotice('Product updated successfully.');
          refresh();
        }}
      />
    );
  return (
    <>
      <header className="workspace-heading">
        <h1>My store.</h1>
        <p className="muted-text">Manage your store catalogue.</p>
      </header>
      <div className="store-toolbar">
        <span>{rows ? rows.length : '—'} products</span>
        <Link className="button button-primary" href="/dashboard?view=add-products">
          Add products
        </Link>
      </div>
      {error && (
        <FailureState
          error={error}
          title="Unable to load store products."
          busy={busy}
          retry={refresh}
        />
      )}
      {!rows && !error && <RecordSkeleton label="Loading store products" />}
      {!error && rows?.length === 0 && (
        <EmptyState
          kind="products"
          title="No products yet."
          description="Add your first grocery product to start building your store catalogue."
          href="/dashboard?view=add-products"
          actionLabel="Add product"
        />
      )}
      <div className="store-list">
        {!error &&
          rows?.map((product) => (
            <article className="store-row" key={product._id}>
              <Image
                src={product.image}
                alt={product.name}
                width={96}
                height={96}
                unoptimized
                className="store-photo"
              />
              <div className="store-info">
                <h2>{product.name}</h2>
                <p>
                  {product.category} · {product.unit}
                </p>
                <p>{product.description}</p>
              </div>
              <div>
                <strong>{money(salePrice(product))}</strong>
                {product.discount > 0 && (
                  <p>
                    <s>{money(product.price)}</s>
                  </p>
                )}
                <p>{product.stock} in stock</p>
              </div>
              <div className="store-actions">
                {confirm === product._id ? (
                  <ConfirmationDialog
                    label="Confirm product deletion"
                    busy={busy}
                    onClose={() => setConfirm(null)}
                  >
                    <p>Delete this product?</p>
                    <Button
                      variant="destructive"
                      loading={busy}
                      onClick={() => void remove(product._id)}
                    >
                      Confirm delete
                    </Button>
                    <Button variant="outline" disabled={busy} onClick={() => setConfirm(null)}>
                      Cancel
                    </Button>
                  </ConfirmationDialog>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      disabled={busy}
                      onClick={() => {
                        setEditing(product);
                        setNotice('');
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="destructive"
                      disabled={busy}
                      onClick={() => setConfirm(product._id)}
                    >
                      Delete
                    </Button>
                  </>
                )}
              </div>
            </article>
          ))}
      </div>
    </>
  );
}
