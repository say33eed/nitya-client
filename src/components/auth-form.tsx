/* eslint-disable @next/next/no-location-assign-relative-destination -- Authentication navigation refreshes session state. */
'use client';
import { notify } from '@/components/toast';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Eye, EyeOff, Check, Circle, ShoppingBasket, Store } from 'lucide-react';
import { Button } from './button';
import { Dropdown } from './dropdown';
import { authClient } from '@/lib/auth-client';
import { authHref, intendedRoute } from '@/lib/auth-destination';

type Mode = 'login' | 'register' | 'forgot' | 'reset';

export function AuthForm({
  mode,
  next,
  oauthError,
}: {
  mode: Mode;
  next?: string;
  oauthError?: string;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [photo, setPhoto] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [role, setRole] = useState<'' | 'customer' | 'manager'>('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [artPending, setArtPending] = useState(true);
  const setMessage = useCallback((message: string) => {
    if (message)
      notify(
        /^(Added|Password updated|If your account exists|\d+ units added to your cart)/.test(
          message,
        )
          ? 'success'
          : /^\d+ units added\./.test(message)
            ? 'warning'
            : 'error',
        message,
      );
  }, []);
  const [attempted, setAttempted] = useState(false);
  useEffect(() => {
    if (oauthError) notify('error', 'Google authentication could not complete. Please try again.');
  }, [oauthError]);
  const register = mode === 'register';
  const recovery = mode === 'forgot' || mode === 'reset';
  const rules = [
    { label: '6–128 characters', valid: password.length >= 6 && password.length <= 128 },
    { label: 'Uppercase letter', valid: /[A-Z]/.test(password) },
    { label: 'Lowercase letter', valid: /[a-z]/.test(password) },
  ];
  const valid = rules.every((rule) => rule.valid);
  function destination() {
    return intendedRoute(new URLSearchParams(window.location.search).get('next') ?? next);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || googleBusy) return;
    setAttempted(true);
    setMessage('');
    if (register && !role) {
      setMessage('Choose an account type.');
      return;
    }
    if ((register || mode === 'reset') && !valid) {
      notify('error', 'Check the password requirements.');
      return;
    }
    if (mode === 'reset' && password !== confirmation) {
      notify('error', 'Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      if (register) {
        const result = await authClient.signUp.email({
          name: name.trim(),
          email,
          password,
          image: photo || undefined,
          requestedRole: role,
        });
        if (result.error)
          throw new Error(
            result.error.status >= 500
              ? 'Registration is temporarily unavailable. Please try again.'
              : result.error.message || 'Registration failed.',
          );
        notify('success', 'Account created successfully.', true);
        window.location.assign('/login?registered=1&next=' + encodeURIComponent(destination()));
      } else if (mode === 'login') {
        const result = await authClient.signIn.email({ email, password });
        if (result.error)
          throw new Error(
            result.error.status >= 500
              ? 'Sign in is temporarily unavailable. Please try again.'
              : result.error.message || 'Sign in failed.',
          );
        notify('success', 'Signed in successfully.', true);
        window.location.assign(destination());
      } else {
        const token = new URLSearchParams(window.location.search).get('token');
        if (mode === 'reset' && !token) throw new Error('This reset link is missing or invalid.');
        const response = await fetch(
          '/api/auth/' + (mode === 'forgot' ? 'request-password-reset' : 'reset-password'),
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(
              mode === 'forgot'
                ? {
                    email,
                    redirectTo: window.location.origin + authHref('/reset-password', destination()),
                  }
                : { token, newPassword: password },
            ),
          },
        );
        if (!response.ok) {
          const error = await response.json().catch(() => null);
          if (mode === 'reset') {
            const message = error?.message;
            if (message === 'Choose a new password different from your current password.') {
              throw new Error(message);
            }
            if (response.status === 400 || response.status === 401) {
              throw new Error('This reset link is invalid or expired. Request a new link.');
            }
          }
          throw new Error('Password recovery is temporarily unavailable. Please try again.');
        }
        if (mode === 'forgot') {
          notify('success', 'If your account exists, check your email for a reset link.');
        } else {
          notify('success', 'Password updated. You can now sign in.', true);
          window.location.replace(authHref('/login', destination()));
        }
      }
    } catch (error) {
      setMessage(
        error instanceof Error && !(error instanceof TypeError)
          ? error.message
          : 'Unable to connect to the account service. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  }
  async function google() {
    if (busy || googleBusy) return;
    if (register && !role) {
      setMessage('Choose an account type.');
      return;
    }
    setGoogleBusy(true);
    setMessage('');
    try {
      const callback = new URL(destination(), window.location.origin);
      callback.searchParams.set('nityaGoogle', register ? 'register' : 'login');
      const result = await authClient.signIn.social({
        provider: 'google',
        requestSignUp: register,
        ...(register ? { additionalData: { requestedRole: role } } : {}),
        callbackURL: callback.href,
        errorCallbackURL:
          window.location.origin +
          (register ? '/register' : '/login') +
          '?oauthError=1&next=' +
          encodeURIComponent(destination()),
      });
      if (result.error)
        throw new Error(
          result.error.status >= 500
            ? 'Google sign in is temporarily unavailable. Please try again.'
            : result.error.message || 'Google sign in failed.',
        );
    } catch (error) {
      setMessage(
        error instanceof Error && !(error instanceof TypeError)
          ? error.message
          : 'Unable to connect to Google sign in. Please try again.',
      );
    } finally {
      setGoogleBusy(false);
    }
  }
  return (
    <main className="auth-layout">
      <section className="auth-content">
        <p className="eyebrow">
          {register ? 'GET STARTED' : recovery ? 'ACCOUNT RECOVERY' : 'WELCOME BACK'}
        </p>
        <h1>
          {register
            ? 'A fresher everyday.'
            : mode === 'forgot'
              ? 'Forgot your password?'
              : mode === 'reset'
                ? 'A fresh start.'
                : 'Good to see you.'}
        </h1>
        <p className="muted-text auth-intro">
          {register
            ? 'Create your nitya account.'
            : recovery
              ? 'Get back to your everyday essentials.'
              : 'Your everyday essentials are just a few clicks away.'}
        </p>
        {oauthError && (
          <p className="auth-recovery-notice" role="alert">
            Google authentication could not complete. Try again or continue with email.
          </p>
        )}
        {register && (
          <div className="auth-label">
            Account type
            <Dropdown
              label="Account type"
              placeholder="Select account type"
              value={role}
              onChange={setRole}
              options={[
                { value: 'customer', label: 'Normal User', icon: <ShoppingBasket size={18} /> },
                { value: 'manager', label: 'Store Manager', icon: <Store size={18} /> },
              ]}
            />
          </div>
        )}
        {!recovery && (
          <>
            <Button
              variant="outline"
              className="auth-wide"
              loading={googleBusy}
              disabled={busy || (register && !role)}
              onClick={google}
            >
              <svg
                style={googleBusy ? { display: 'none' } : undefined}
                width="20"
                height="20"
                viewBox="0 0 48 48"
                aria-hidden="true"
              >
                <path
                  fill="#4285F4"
                  d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.9-3.6 6.1-8.8 6.1-14.9z"
                />
                <path
                  fill="#34A853"
                  d="M24 44c5.5 0 10.1-1.8 13.5-4.6l-6.6-5a12.3 12.3 0 0 1-18.3-6.5H5.8v5.2A20 20 0 0 0 24 44z"
                />
                <path
                  fill="#FBBC05"
                  d="M12.6 27.9a12 12 0 0 1 0-7.8v-5.2H5.8a20 20 0 0 0 0 18.2z"
                />
                <path
                  fill="#EA4335"
                  d="M24 12c3 0 5.7 1 7.8 3.1l5.8-5.7A19.2 19.2 0 0 0 24 4 20 20 0 0 0 5.8 14.9l6.8 5.2A12 12 0 0 1 24 12z"
                />
              </svg>
              Continue with Google
            </Button>
            <div className="auth-divider">or continue with email</div>
          </>
        )}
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
          onSubmit={submit}
          className="auth-form"
        >
          {register && (
            <>
              <label className="auth-label">
                Full name
                <input
                  className="field"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
            </>
          )}
          {mode !== 'reset' && (
            <label className="auth-label">
              Email address
              <input
                className="field"
                type="email"
                autoComplete="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
          )}
          {register && (
            <label className="auth-label">
              Photo URL (optional)
              <input
                className="field"
                type="url"
                placeholder="https://..."
                value={photo}
                onChange={(e) => setPhoto(e.target.value)}
              />
            </label>
          )}
          {mode !== 'forgot' && (
            <>
              <label className="auth-label">
                {mode === 'reset' ? 'New password' : 'Password'}
                <span className="password-wrap">
                  <input
                    className="field"
                    type={visible ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    required
                    maxLength={128}
                    aria-invalid={attempted && mode !== 'login' && !valid}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    className="password-toggle"
                    type="button"
                    aria-label={visible ? 'Hide password' : 'Show password'}
                    onClick={() => setVisible(!visible)}
                  >
                    {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </span>
              </label>
              {mode === 'reset' && (
                <label className="auth-label">
                  Confirm new password
                  <input
                    className="field"
                    type={visible ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    maxLength={128}
                    aria-invalid={attempted && password !== confirmation}
                    value={confirmation}
                    onChange={(e) => setConfirmation(e.target.value)}
                  />
                </label>
              )}
              {mode === 'login' && (
                <Link className="auth-link auth-forgot" href={authHref('/forgot-password', next)}>
                  Forgot password?
                </Link>
              )}
              {(register || mode === 'reset') && (
                <div className="password-rules">
                  {rules.map((rule) => (
                    <span key={rule.label} className={rule.valid ? 'rule-valid' : ''}>
                      {rule.valid ? <Check size={15} /> : <Circle size={13} />} {rule.label}
                    </span>
                  ))}
                  {mode === 'reset' && (
                    <span className={confirmation && password === confirmation ? 'rule-valid' : ''}>
                      {confirmation && password === confirmation ? (
                        <Check size={15} />
                      ) : (
                        <Circle size={13} />
                      )}{' '}
                      Passwords match
                    </span>
                  )}
                  {attempted && !valid && (
                    <p className="auth-error">Please meet all password requirements.</p>
                  )}
                </div>
              )}
            </>
          )}
          <Button
            type="submit"
            size="lg"
            loading={busy}
            disabled={googleBusy || (register && !role)}
            className="auth-wide"
          >
            {register
              ? 'Create account'
              : mode === 'forgot'
                ? 'Send reset link'
                : mode === 'reset'
                  ? 'Reset password'
                  : 'Sign in'}
          </Button>
        </form>
        {mode === 'reset' && (
          <Link className="auth-link" href={authHref('/forgot-password', next)}>
            Request a new reset link
          </Link>
        )}
        <p className="auth-footer">
          {register
            ? 'Already have an account?'
            : recovery
              ? 'Remember your password?'
              : 'New to nitya?'}{' '}
          <Link
            className="auth-link"
            href={authHref(register || recovery ? '/login' : '/register', next)}
          >
            {register || recovery ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
      </section>
      <aside className="auth-art">
        {artPending && (
          <span className="nitya-image-placeholder nitya-skeleton" aria-hidden="true" />
        )}
        <Image
          src="/images/auth-groceries.webp"
          alt="Bangladeshi everyday groceries, rice, lentils, vegetables and fruit"
          fill
          sizes="(min-width: 1024px) 50vw, 100vw"
          priority
          onLoad={() => setArtPending(false)}
          onError={() => setArtPending(false)}
        />
        <div className="auth-art-caption">
          <h2>Fresh essentials. Every day.</h2>
          <p>Everyday needs, simplified.</p>
        </div>
      </aside>
    </main>
  );
}
