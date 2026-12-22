'use client';

import { useState, type FormEvent } from 'react';
import { Button } from './button';
import Image from 'next/image';
import Link from 'next/link';
import { authClient } from '@/lib/auth-client';

export function DashboardEntry() {
  const { data, isPending, error, refetch } = authClient.useSession();
  return (
    <main className="dashboard-page">
      <h1>Dashboard</h1>
      {isPending ? (
        <p>Loading account…</p>
      ) : error ? (
        <p role="alert">Unable to load your account.</p>
      ) : !data ? (
        <p>
          Please{' '}
          <Link className="auth-link" href="/login?next=/dashboard">
            sign in
          </Link>
          .
        </p>
      ) : (
        <>
          <h2>Welcome, {data.user.name}.</h2>
          <p className="muted-text">
            {data.user.role === 'manager' && !data.user.active
              ? 'Your store manager account is awaiting approval.'
              : data.user.role === 'admin'
                ? 'Admin dashboard'
                : data.user.role === 'manager'
                  ? 'Store manager dashboard'
                  : 'Customer dashboard'}
          </p>
          <Profile key={data.user.id} user={data.user} refresh={refetch} />
        </>
      )}
    </main>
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
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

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
      setSaved(true);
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
        <form onSubmit={save} className="profile-form">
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
          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}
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
              setSaved(false);
              setError('');
              setEditing(true);
            }}
          >
            Edit profile
          </Button>
          {saved && (
            <p role="status" className="mt-3">
              Profile saved.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
