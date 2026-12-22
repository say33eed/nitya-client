/* eslint-disable @next/next/no-location-assign-relative-destination -- Authentication navigation refreshes session state. */
'use client';

import { useState } from 'react';
import { CircleUserRound, LogOut, UserRound } from 'lucide-react';
import Link from 'next/link';
import { authClient } from '@/lib/auth-client';
import { Button } from './button';
import { ThemeControl } from './theme';

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [failed, setFailed] = useState(false);
  const { data } = authClient.useSession();
  return (
    <header className="nav-shell">
      <nav className="navbar" aria-label="Main navigation">
        <Link href="/" className="brand" aria-label="nitya home">
          <svg viewBox="0 0 44 44" width="36" height="36" aria-hidden="true">
            <rect width="44" height="44" rx="12" fill="#C5F36B" />
            <path
              d="M12 31 V21 A10 10 0 0 1 32 21 V31"
              fill="none"
              stroke="#080808"
              strokeWidth="6"
              strokeLinecap="round"
            />
          </svg>
          <span>nitya</span>
        </Link>
        <Link href="/" className="nav-link">
          Home
        </Link>
        <ThemeControl />
        {data ? (
          <>
            <Link href="/dashboard" className="nav-link">
              Dashboard
            </Link>
            <div
              className="dropdown"
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  setOpen(false);
                  event.currentTarget.querySelector('button')?.focus();
                }
              }}
            >
              <Button
                size="icon"
                variant="outline"
                aria-label="Account menu"
                aria-expanded={open}
                aria-controls="account-actions"
                onClick={() => setOpen(!open)}
              >
                <CircleUserRound size={22} />
              </Button>
              <div className="dropdown-menu" hidden={!open} id="account-actions">
                <Link
                  className="dropdown-option"
                  href="/dashboard#profile"
                  onClick={() => setOpen(false)}
                >
                  <UserRound size={17} /> My profile
                </Link>
                <button
                  type="button"
                  className="dropdown-option"
                  aria-disabled={signingOut}
                  onClick={async () => {
                    if (signingOut) return;
                    setSigningOut(true);
                    setFailed(false);
                    try {
                      const result = await authClient.signOut();
                      if (!result.error) return window.location.assign('/');
                    } catch {
                      // Keep the session visible so the user can retry.
                    }
                    setFailed(true);
                    setSigningOut(false);
                  }}
                >
                  <LogOut size={17} /> {signingOut ? 'Signing out...' : 'Sign out'}
                </button>
                {failed && (
                  <p className="auth-error" role="alert">
                    Sign out failed.
                  </p>
                )}
              </div>
            </div>
          </>
        ) : (
          <>
            <Link href="/login" className="nav-link">
              Sign in
            </Link>
            <Link href="/register" className="button button-primary button-sm">
              Register
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
