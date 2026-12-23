'use client';
import { RecordSkeleton } from '@/components/loading';
import { notify } from '@/components/toast';
import { useCallback, useEffect, useState } from 'react';
import { UsersRound } from 'lucide-react';
import { Button } from '../button';
import { ConfirmationDialog } from './confirmation-dialog';
import { requestData } from '@/lib/catalogue';
type Manager = { id: string; name: string; email: string; active: boolean };
export function AdminManagers() {
  const [rows, setRows] = useState<Manager[] | null>(null);
  const [error, setErrorState] = useState('');
  const setError = useCallback((message: string) => {
    setErrorState(message);
    if (message) notify('error', message);
  }, []);
  const setNotice = useCallback((message: string) => {
    if (message) notify('success', message);
  }, []);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<Manager | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    requestData<Manager[]>('/api/admin/managers', { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setRows(data);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted)
          setError(cause instanceof Error ? cause.message : 'Unable to load managers.');
      });
    return () => controller.abort();
  }, [revision, setError]);
  async function update() {
    if (!confirm || busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await requestData<{ id: string; active: boolean }>(
        '/api/admin/managers/' + encodeURIComponent(confirm.id),
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ active: !confirm.active }),
        },
      );
      setRows(
        (old) =>
          old?.map((row) => (row.id === result.id ? { ...row, active: result.active } : row)) ??
          null,
      );
      setNotice(result.active ? 'Manager activated.' : 'Manager deactivated.');
      setConfirm(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to update manager.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="manager-directory">
      <header className="workspace-heading">
        <p className="muted-text">Administration</p>
        <h1>Store managers.</h1>
        <p className="muted-text">Manage store manager accounts.</p>
      </header>
      {error && (
        <div role="alert">
          <p>{error}</p>
          <Button
            variant="outline"
            onClick={() => {
              setError('');
              setRevision((v) => v + 1);
            }}
          >
            Retry list
          </Button>
        </div>
      )}
      <div className="workspace-tile manager-list">
        {!rows && !error && <RecordSkeleton label="Loading managers" />}
        {rows?.length === 0 && <p>No registered store managers.</p>}
        {rows && rows.length > 0 && (
          <>
            <div className="manager-row manager-table-head">
              <span>Manager</span>
              <span>Email</span>
              <span>Status</span>
              <span>Action</span>
            </div>
            {rows.map((row) => (
              <div className="manager-row" key={row.id}>
                <div className="manager-name">
                  <UsersRound size={20} />
                  <strong>{row.name}</strong>
                </div>
                <span className="muted-text">{row.email}</span>
                <span className="manager-status" data-active={row.active}>
                  {row.active ? 'Active' : 'Inactive'}
                </span>
                <Button
                  size="sm"
                  variant={row.active ? 'outline' : 'accent'}
                  disabled={busy || !!confirm}
                  onClick={() => {
                    setConfirm(row);
                    setNotice('');
                  }}
                >
                  {row.active ? 'Deactivate' : 'Activate'}
                </Button>
              </div>
            ))}
          </>
        )}
      </div>
      {confirm && (
        <ConfirmationDialog
          label="Confirm manager status change"
          busy={busy}
          onClose={() => setConfirm(null)}
        >
          <h2>
            {confirm.active ? 'Deactivate' : 'Activate'} {confirm.name}?
          </h2>
          <p>
            {confirm.active
              ? 'This manager will lose access to store management.'
              : 'This manager will gain access to their assigned store.'}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              loading={busy}
              variant={confirm.active ? 'destructive' : 'accent'}
              onClick={() => void update()}
            >
              Confirm
            </Button>
            <Button variant="outline" disabled={busy} onClick={() => setConfirm(null)}>
              Cancel
            </Button>
          </div>
        </ConfirmationDialog>
      )}
    </section>
  );
}
