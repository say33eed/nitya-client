'use client';
import { RecordSkeleton } from '@/components/loading';
import { notify } from '@/components/toast';
import { useEffect, useState } from 'react';
import { Button } from '../button';
import { Dropdown } from '../dropdown';
import { ConfirmationDialog } from './confirmation-dialog';
import { requestData } from '@/lib/catalogue';
type Role = 'customer' | 'manager' | 'admin';
type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  blocked: boolean;
};
const options = [
  { value: 'customer', label: 'Customer' },
  { value: 'manager', label: 'Store manager' },
  { value: 'admin', label: 'Admin' },
] as const;
export function AdminManagers({ userId }: { userId: string }) {
  const [rows, setRows] = useState<User[] | null>(null);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<User | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    requestData<User[]>('/api/admin/users', { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setRows(data);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted)
          setError(cause instanceof Error ? cause.message : 'Unable to load users.');
      });
    return () => controller.abort();
  }, [revision]);
  async function save() {
    if (!draft || busy) return;
    setBusy(true);
    try {
      const result = await requestData<User>('/api/admin/users/' + encodeURIComponent(draft.id), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: draft.role, active: draft.active, blocked: draft.blocked }),
      });
      setRows((old) => old?.map((row) => (row.id === result.id ? result : row)) ?? null);
      setDraft(null);
      notify('success', 'Account updated.');
    } catch (cause) {
      notify('error', cause instanceof Error ? cause.message : 'Unable to update account.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="manager-directory">
      <header className="workspace-heading">
        <p className="muted-text">Administration</p>
        <h1>Manage users.</h1>
        <p className="muted-text">Manage roles, store approvals and account access.</p>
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
        {!rows && !error && <RecordSkeleton label="Loading users" />}
        {rows?.length === 0 && <p>No registered users.</p>}
        {rows && rows.length > 0 && (
          <>
            <div className="manager-row manager-table-head">
              <span>User</span>
              <span>Email</span>
              <span>Status</span>
              <span>Action</span>
            </div>
            {rows.map((row) => (
              <div className="manager-row" key={row.id}>
                <div>
                  <strong>{row.name}</strong>
                  <p className="muted-text">
                    {options.find((option) => option.value === row.role)?.label ?? row.role}
                    {row.id === userId ? ' · You' : ''}
                  </p>
                </div>
                <span className="muted-text">{row.email}</span>
                <span className="manager-status" data-active={row.active && !row.blocked}>
                  {row.blocked ? 'Blocked' : row.active ? 'Active' : 'Inactive'}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy || row.id === userId || row.role === 'admin'}
                  onClick={() => setDraft({ ...row })}
                >
                  Manage
                </Button>
              </div>
            ))}
          </>
        )}
      </div>
      {draft && (
        <ConfirmationDialog label="Manage account" busy={busy} onClose={() => setDraft(null)}>
          <h2>Manage {draft.name}</h2>
          <p>{draft.email}</p>
          <div className="profile-form">
            <label className="auth-label">Role</label>
            <Dropdown<Role>
              label="Role"
              value={draft.role}
              options={options}
              disabled={busy}
              onChange={(role) =>
                setDraft({
                  ...draft,
                  role,
                  active: role === 'manager' ? draft.role === 'manager' && draft.active : true,
                })
              }
            />
            {draft.role === 'manager' && (
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={draft.active}
                  disabled={busy}
                  onChange={(event) => setDraft({ ...draft, active: event.target.checked })}
                />{' '}
                Activate store manager
              </label>
            )}
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={draft.blocked}
                disabled={busy}
                onChange={(event) => setDraft({ ...draft, blocked: event.target.checked })}
              />{' '}
              Block account
            </label>
            <p className="muted-text">
              Role changes and blocking end existing sessions. Admin promotions cannot be reversed
              here.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button
                loading={busy}
                variant={draft.blocked ? 'destructive' : 'accent'}
                onClick={() => void save()}
              >
                Save changes
              </Button>
              <Button variant="outline" disabled={busy} onClick={() => setDraft(null)}>
                Cancel
              </Button>
            </div>
          </div>
        </ConfirmationDialog>
      )}
    </section>
  );
}
