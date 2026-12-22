'use client';
import { useEffect, useState } from 'react';
import { CircleCheck, CircleX, Info, TriangleAlert, X } from 'lucide-react';
import './toast.css';
import { authClient } from '@/lib/auth-client';
type Kind = 'success' | 'error' | 'warning' | 'info';
type Notice = { kind: Kind; message: string; id: number; expires: number };
let sequence = 0;
export function notify(kind: Kind, message: string, redirect = false) {
  if (!message) return;
  if (redirect) {
    try {
      sessionStorage.setItem('nitya:toast', JSON.stringify({ kind, message }));
    } catch {
      /* optional storage */
    }
    return;
  }
  window.dispatchEvent(new CustomEvent('nitya:toast', { detail: { kind, message } }));
}
export function ToastHost() {
  const [items, setItems] = useState<Notice[]>([]);
  useEffect(() => {
    function receive(kind: Kind, message: string) {
      const now = Date.now();
      const id = ++sequence;
      setItems((old) => [
        ...old.filter((item) => item.kind !== kind || item.message !== message).slice(-3),
        { kind, message, id, expires: now + (kind === 'error' ? 5000 : 3000) },
      ]);
    }
    function listener(event: Event) {
      const { kind, message } = (event as CustomEvent<{ kind: Kind; message: string }>).detail;
      receive(kind, message);
    }
    window.addEventListener('nitya:toast', listener);
    const restore = setTimeout(() => {
      try {
        const raw = sessionStorage.getItem('nitya:toast');
        sessionStorage.removeItem('nitya:toast');
        if (raw) {
          const { kind, message } = JSON.parse(raw);
          if (['success', 'error', 'warning', 'info'].includes(kind) && typeof message === 'string')
            receive(kind, message);
        }
      } catch {
        /* optional storage */
      }
    }, 0);
    return () => {
      clearTimeout(restore);
      window.removeEventListener('nitya:toast', listener);
    };
  }, []);
  useEffect(() => {
    const timers = items.map((item) =>
      setTimeout(
        () => {
          setItems((old) => old.filter((x) => x.id !== item.id));
        },
        Math.max(0, item.expires - Date.now()),
      ),
    );
    return () => timers.forEach(clearTimeout);
  }, [items]);
  useEffect(() => {
    const url = new URL(window.location.href);
    const mode = url.searchParams.get('nityaGoogle');
    if (mode !== 'login' && mode !== 'register') return;
    let cancelled = false;
    void authClient
      .getSession()
      .then((result) => {
        if (cancelled) return;
        url.searchParams.delete('nityaGoogle');
        window.history.replaceState(null, '', url.pathname + url.search + url.hash);
        if (result.data?.user)
          notify(
            'success',
            mode === 'register'
              ? 'Google account authentication successful.'
              : 'Signed in with Google successfully.',
          );
        else notify('error', 'Unable to confirm Google authentication. Please sign in again.');
      })
      .catch(() => {
        if (!cancelled) notify('error', 'Unable to confirm Google authentication.');
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return (
    <div className="nitya-toasts" aria-label="Notifications">
      {items.map((item) => {
        const Icon = { success: CircleCheck, error: CircleX, warning: TriangleAlert, info: Info }[
          item.kind
        ];
        return (
          <div
            key={item.id}
            className="nitya-toast"
            data-kind={item.kind}
            role={item.kind === 'error' ? 'alert' : 'status'}
          >
            <Icon size={22} className="nitya-toast-icon" aria-hidden="true" />
            <div className="nitya-toast-copy">
              <strong>
                {item.kind === 'info'
                  ? 'Information'
                  : item.kind.charAt(0).toUpperCase() + item.kind.slice(1)}
              </strong>
              <span>{item.message}</span>
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setItems((old) => old.filter((x) => x.id !== item.id))}
            >
              <X size={18} />
            </button>
            <div className="nitya-toast-progress" aria-hidden="true" />
          </div>
        );
      })}
    </div>
  );
}
