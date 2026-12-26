'use client';
import { FailureState } from '@/components/failure-state';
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
type AuditSettings = Pick<User, 'role' | 'active' | 'blocked'>;
type Audit = {
  id: string;
  actor: { name: string };
  target: { name: string };
  before: AuditSettings;
  after: AuditSettings;
  createdAt: string;
};
function describe(value: AuditSettings) {
  return `${value.role} · ${value.blocked ? 'Blocked' : value.active ? 'Active' : 'Inactive'}`;
}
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
  const [audit, setAudit] = useState<Audit[] | null>(null);
  const [auditError, setAuditError] = useState('');
  const [draft, setDraft] = useState<User | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    requestData<User[]>('/api/admin/users', { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) {
          setRows(data);
          setError('');
        }
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted)
          setError(cause instanceof Error ? cause.message : 'Unable to load users.');
      });
    requestData<Audit[]>('/api/admin/users/audit', { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) {
          setAudit(data);
          setAuditError('');
        }
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted)
          setAuditError(cause instanceof Error ? cause.message : 'Unable to load audit history.');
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
      setRevision((value) => value + 1);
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
        <FailureState
          error={error}
          title="Unable to load users."
          retry={() => {
            setError('');
            setRows(null);
            setRevision((v) => v + 1);
          }}
        />
      )}
      <div className="workspace-tile manager-list">
        {!rows && !error && <RecordSkeleton label="Loading users" />}
        {!error && rows?.length === 0 && <p>No registered users.</p>}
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
                  disabled={busy || row.id === userId}
                  onClick={() => setDraft({ ...row })}
                >
                  Manage
                </Button>
              </div>
            ))}
          </>
        )}
      </div>
      <div className="workspace-heading">
        <h2>Administrative activity.</h2>
        <p className="muted-text">Latest 50 account permission changes.</p>
      </div>
      <div className="workspace-tile manager-list">
        {auditError && (
          <FailureState
            error={auditError}
            title="Unable to load audit history."
            retry={() => {
              setAuditError('');
              setAudit(null);
              setRevision((v) => v + 1);
            }}
          />
        )}
        {!audit && !auditError && <RecordSkeleton label="Loading activity" />}
        {!auditError && audit?.length === 0 && <p>No permission changes recorded yet.</p>}
        {!auditError &&
          audit?.map((entry) => (
            <article
              key={entry.id}
              className="border-b border-[var(--border)] py-4 last:border-0 break-words"
            >
              <strong>
                {entry.actor.name} updated {entry.target.name}
              </strong>
              <p className="muted-text">{new Date(entry.createdAt).toLocaleString()}</p>
              <p>
                {describe(entry.before)} → {describe(entry.after)}
              </p>
            </article>
          ))}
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
                  blocked: role === 'admin' ? false : draft.blocked,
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
                disabled={busy || draft.role === 'admin'}
                onChange={(event) => setDraft({ ...draft, blocked: event.target.checked })}
              />{' '}
              Block account
            </label>
            <p className="muted-text">
              Permission changes end existing sessions. You cannot modify your own permissions. To
              block an administrator, select a non-admin role first.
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
