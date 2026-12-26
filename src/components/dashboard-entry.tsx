'use client';
import { WorkspaceSkeleton, CartSkeleton } from '@/components/loading';
import { notify } from '@/components/toast';
import { useCallback, Suspense, useState, type FormEvent } from 'react';
import { ManageCategories } from './dashboard/manage-categories';
import { CustomerOrders } from './dashboard/customer-orders';
import { CheckoutView } from './dashboard/checkout-view';
import { CartView } from './dashboard/cart-view';
import { CustomerOverview } from './dashboard/customer-overview';
import { ManagerOrders } from './dashboard/manager-orders';
import { MyStore } from './dashboard/my-store';
import { AddProducts } from './dashboard/add-products';
import { Button } from './button';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, LockKeyhole } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { AdminTransactions } from './dashboard/admin-transactions';
import { AdminManagers } from './dashboard/admin-managers';
import { ManagerOverview } from './dashboard/manager-overview';
import { AdminOverview } from './dashboard/admin-overview';
import { DashboardShell, WorkspaceTile } from './dashboard/shell';

export function DashboardEntry({ view: initialView = 'overview' }: { view?: string }) {
  const params = useSearchParams();
  const requested = params?.get('view') ?? (params ? 'overview' : initialView);
  const requestedView = [
    'overview',
    'my-orders',
    'checkout',
    'cart',
    'profile',
    'managers',
    'transactions',
    'add-products',
    'my-store',
    'manage-orders',
    'categories',
  ].includes(requested)
    ? requested
    : 'overview';
  const { data, isPending, error, refetch } = authClient.useSession();
  const role = data?.user.role;
  const allowed = [
    'overview',
    'profile',
    ...(data?.user.active === true
      ? role === 'customer'
        ? ['cart', 'checkout', 'my-orders']
        : role === 'manager' && data.user.storeId
          ? ['my-store', 'add-products', 'manage-orders', 'categories']
          : role === 'admin'
            ? ['managers', 'transactions', 'categories']
            : []
      : []),
  ];
  const view = !data || allowed.includes(requestedView) ? requestedView : 'overview';
  if (isPending) return <WorkspaceSkeleton view={view} />;
  if (error)
    return (
      <main className="workspace-loading">
        <p role="alert">Unable to load your account.</p>
        <Button onClick={() => void refetch()}>Retry</Button>
      </main>
    );
  if (!data) {
    const query = params?.toString();
    const next = query
      ? `/dashboard?${query}`
      : view === 'overview'
        ? '/dashboard'
        : `/dashboard?view=${view}`;
    return (
      <main className="error-page" aria-labelledby="dashboard-access-title">
        <div className="error-panel">
          <div className="error-symbol">
            <LockKeyhole size={34} strokeWidth={1.5} aria-hidden="true" />
          </div>
          <p className="error-kicker">Your workspace</p>
          <h1 id="dashboard-access-title">Sign in to continue.</h1>
          <p className="error-copy">Access your dashboard and manage your account securely.</p>
          <div className="error-actions">
            <Link
              className="button button-accent button-md"
              href={`/login?next=${encodeURIComponent(next)}`}
            >
              Sign in
            </Link>
            <Link className="button button-outline button-md" href="/">
              <ArrowLeft size={17} aria-hidden="true" />
              Back to home
            </Link>
          </div>
        </div>
      </main>
    );
  }
  const user = data.user;
  if (user.blocked === true)
    return (
      <main className="workspace-loading">
        <p role="alert">Your account is blocked.</p>
      </main>
    );
  return (
    <DashboardShell role={user.role ?? 'customer'} active={user.active === true} view={view}>
      {view === 'my-orders' && user.role === 'customer' && user.active === true ? (
        <CustomerOrders key={user.id} />
      ) : view === 'checkout' && user.role === 'customer' && user.active === true ? (
        <Suspense fallback={<CartSkeleton checkout />}>
          <CheckoutView key={user.id} name={user.name} userId={user.id} />
        </Suspense>
      ) : view === 'cart' && user.role === 'customer' && user.active === true ? (
        <CartView key={user.id} />
      ) : view === 'manage-orders' &&
        user.role === 'manager' &&
        user.active === true &&
        user.storeId ? (
        <ManagerOrders key={user.id} />
      ) : view === 'my-store' && user.role === 'manager' && user.active === true && user.storeId ? (
        <MyStore key={user.id} />
      ) : view === 'add-products' &&
        user.role === 'manager' &&
        user.active === true &&
        user.storeId ? (
        <AddProducts key={user.id} />
      ) : view === 'categories' &&
        user.active === true &&
        (user.role === 'admin' || (user.role === 'manager' && user.storeId)) ? (
        <ManageCategories key={user.id} role={user.role} />
      ) : view === 'profile' ? (
        <Profile key={user.id} user={user} refresh={refetch} />
      ) : view === 'managers' && user.role === 'admin' && user.active === true ? (
        <AdminManagers userId={user.id} />
      ) : view === 'transactions' && user.role === 'admin' && user.active === true ? (
        <AdminTransactions />
      ) : (
        <>
          <header className="workspace-heading">
            <p className="muted-text">
              {user.role === 'admin'
                ? 'Administration'
                : user.role === 'manager'
                  ? 'Store management'
                  : 'Personal workspace'}
            </p>
            <h1>Welcome, {user.name}.</h1>
          </header>
          {user.role === 'admin' && user.active === true ? (
            <AdminOverview key={user.id} />
          ) : user.role === 'manager' && user.active === true && user.storeId ? (
            <ManagerOverview key={user.id} />
          ) : user.role === 'customer' && user.active === true ? (
            <CustomerOverview key={user.id} />
          ) : (
            <div className="workspace-bento">
              <WorkspaceTile hero title="Your workspace">
                <p>
                  {user.role === 'manager' && !user.active
                    ? 'Your store manager account is awaiting approval.'
                    : 'Your account is ready.'}
                </p>
              </WorkspaceTile>
              <WorkspaceTile title="My profile">
                <p>{user.email}</p>
                <Link className="auth-link" href="/dashboard?view=profile">
                  Manage profile
                </Link>
              </WorkspaceTile>
            </div>
          )}
        </>
      )}
    </DashboardShell>
  );
}
function Profile({
  user,
  refresh,
}: {
  user: typeof authClient.$Infer.Session.user;
  refresh: () => Promise<unknown>;
}) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const setError = useCallback((message: string) => {
    if (message) notify('error', message);
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get('name')).trim();
    const image = String(form.get('image')).trim();
    if (!name) return setError('Enter your name.');
    if (image && !/^https?:\/\//i.test(image)) return setError('Use an HTTP or HTTPS photo URL.');
    setSaving(true);
    setError('');
    try {
      const result = await authClient.updateUser({ name, image: image || null });
      if (result.error) return setError('Could not save your profile. Please try again.');
      await refresh();
      setEditing(false);
      notify('success', 'Profile updated successfully.');
    } catch {
      setError('Could not confirm your changes. Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="surface profile-card" id="profile" aria-labelledby="profile-title">
      <div className="profile-summary">
        {user.image && /^https?:\/\//i.test(user.image) ? (
          <Image
            src={user.image}
            alt=""
            width={72}
            height={72}
            unoptimized
            referrerPolicy="no-referrer"
          />
        ) : (
          <span aria-hidden="true">{user.name.slice(0, 1).toUpperCase()}</span>
        )}
        <div>
          <h2 id="profile-title">My profile</h2>
          <p>{user.name}</p>
          <p className="muted-text">{user.email}</p>
        </div>
      </div>
      {editing ? (
        <form
          onInvalid={(event) => {
            event.preventDefault();
            const field = event.target;
            if (
              field instanceof HTMLInputElement ||
              field instanceof HTMLTextAreaElement ||
              field instanceof HTMLSelectElement
            )
              notify('error', field.validationMessage);
          }}
          onSubmit={save}
          className="profile-form"
        >
          <label className="auth-label">
            Full name
            <input
              className="field"
              name="name"
              autoComplete="name"
              defaultValue={user.name}
              required
              disabled={saving}
            />
          </label>
          <label className="auth-label">
            Photo URL (optional)
            <input
              className="field"
              name="image"
              type="url"
              defaultValue={user.image ?? ''}
              placeholder="https://..."
              disabled={saving}
            />
          </label>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" loading={saving}>
              Save changes
            </Button>
            <Button variant="outline" disabled={saving} onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div>
          <Button
            variant="outline"
            onClick={() => {
              setError('');
              setEditing(true);
            }}
          >
            Edit profile
          </Button>
        </div>
      )}
    </section>
  );
}
