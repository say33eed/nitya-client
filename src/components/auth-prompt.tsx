'use client';
import {
  createContext,
  useContext,
  useCallback,
  useRef,
  useState,
  useEffect,
  type ReactNode,
} from 'react';
import Link from 'next/link';
import { UserRound, X } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { useRouter, usePathname } from 'next/navigation';
import styles from './auth-prompt.module.css';
const Prompt = createContext<(destination: string) => void>(() => {});
export function useAuthPrompt() {
  return useContext(Prompt);
}
export function AuthPromptProvider({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [next, setNext] = useState('/');
  const open = useCallback((destination: string) => {
    setNext(destination);
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  const pathname = usePathname();
  useEffect(() => {
    const url = new URL(window.location.href);
    const destination = url.searchParams.get('authNext');
    if (!destination || !/^\/(?:cart|shop\/[^/?#]+)$/.test(destination)) return;
    url.searchParams.delete('authNext');
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    requestAnimationFrame(() => open(destination));
  }, [pathname, open]);
  const close = () => dialog.current?.close();
  return (
    <Prompt.Provider value={open}>
      {children}
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby="auth-prompt-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div className={styles.content}>
          <button type="button" className={styles.close} aria-label="Close" onClick={close}>
            <X size={20} />
          </button>
          <div className={styles.symbol}>
            <UserRound size={28} />
          </div>
          <h2 id="auth-prompt-title">Let&apos;s get you started.</h2>
          <p>Sign in or create an account to continue shopping with nitya.</p>
          <Link
            className="button button-accent"
            href={'/login?next=' + encodeURIComponent(next)}
            onClick={close}
          >
            Sign in
          </Link>
          <Link
            className="button button-secondary"
            href={'/register?next=' + encodeURIComponent(next)}
            onClick={close}
          >
            Create an account
          </Link>
          <button type="button" className={styles.browse} onClick={close}>
            Continue browsing
          </button>
        </div>
      </dialog>
    </Prompt.Provider>
  );
}
export function ProtectedLink({
  destination,
  children,
}: {
  destination: string;
  children: ReactNode;
}) {
  const { data, isPending, error } = authClient.useSession();
  const open = useAuthPrompt();
  const router = useRouter();
  return (
    <button
      type="button"
      className="button button-primary"
      disabled={isPending}
      onClick={() => {
        if (data?.user || error) router.push(destination);
        else open(destination);
      }}
    >
      {children}
    </button>
  );
}
