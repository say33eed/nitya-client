'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUp, Maximize2, Minimize2, SquarePen, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { useAuthPrompt } from './auth-prompt';
import { Button } from './button';
import { notify } from './toast';
import { money, requestData, salePrice, type Product } from '@/lib/catalogue';
import styles from './grocery-assistant.module.css';
type Message = { role: 'user' | 'model'; text: string; products?: Product[] };
const historyPrefix = 'nitya:assistant:history:';
function readHistory(key: string): Message[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (!Array.isArray(value)) return [];
    return value
      .filter((m): m is Message =>
        Boolean(m && (m.role === 'user' || m.role === 'model') && typeof m.text === 'string'),
      )
      .slice(-40);
  } catch {
    return [];
  }
}
function saveHistory(key: string, messages: Message[]) {
  try {
    localStorage.setItem(key, JSON.stringify(messages.slice(-40)));
  } catch {
    /* Storage may be unavailable. */
  }
}
const suggestions = [
  'Plan my weekly groceries',
  'What can I cook today?',
  'Groceries within my budget',
  'Find product alternatives',
];
export function GroceryAssistant() {
  const path = usePathname();
  const { data, isPending } = authClient.useSession();
  const prompt = useAuthPrompt();
  const previousAccount = useRef<string | null>(null);
  useEffect(() => {
    if (isPending) return;
    const current = data?.user.id ?? null;
    if (previousAccount.current && previousAccount.current !== current) {
      try {
        localStorage.removeItem(historyPrefix + previousAccount.current);
      } catch {
        /* Storage may be unavailable. */
      }
    }
    previousAccount.current = current;
  }, [data?.user.id, isPending]);
  if (path !== '/' && !path.startsWith('/shop') && path !== '/dashboard') return null;
  if (path === '/dashboard' && (!data?.user || data.user.role !== 'customer' || !data.user.active))
    return null;
  if (data?.user && data.user.role !== 'customer') return null;
  return (
    <Assistant
      key={data?.user.id ?? 'guest'}
      accountId={data?.user.id ?? null}
      dashboard={path === '/dashboard'}
      allowed={Boolean(data?.user)}
      pending={isPending}
      signIn={() => prompt(path)}
    />
  );
}
export function IntelligentCart({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h5l5 20h22l5-15H12" />
      <circle cx="19" cy="39" r="2.5" fill="currentColor" />
      <circle cx="34" cy="39" r="2.5" fill="currentColor" />
      <path
        d="M28 3l2.8 7.2L38 13l-7.2 2.8L28 23l-2.8-7.2L18 13l7.2-2.8Z"
        fill="currentColor"
        stroke="none"
      />
      <path d="M40 2v7m-3.5-3.5h7" />
    </svg>
  );
}
function Assistant({
  accountId,
  dashboard,
  allowed,
  pending,
  signIn,
}: {
  accountId: string | null;
  dashboard: boolean;
  allowed: boolean;
  pending: boolean;
  signIn: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [maximized, setMaximized] = useState(false);
  const launcher = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 767px)');
    const show = (element: HTMLDialogElement) => {
      if (mobile.matches) element.showModal();
      else element.show();
    };
    const open = () => {
      if (pending) return;
      if (!allowed) {
        signIn();
        return;
      }
      const element = dialog.current;
      if (element && !element.open) {
        launcher.current =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        show(element);
        requestAnimationFrame(() => {
          const list = bottom.current?.parentElement;
          if (list) list.scrollTop = list.scrollHeight;
        });
      }
    };
    const resize = () => {
      const element = dialog.current;
      if (element?.open) {
        element.close();
        show(element);
      }
    };
    const escape = (event: KeyboardEvent) => {
      if (
        event.key === 'Escape' &&
        !event.defaultPrevented &&
        !mobile.matches &&
        dialog.current?.open
      ) {
        dialog.current.close();
      }
    };
    window.addEventListener('nitya:open-assistant', open);
    mobile.addEventListener('change', resize);
    window.addEventListener('keydown', escape);
    return () => {
      window.removeEventListener('nitya:open-assistant', open);
      mobile.removeEventListener('change', resize);
      window.removeEventListener('keydown', escape);
    };
  }, [allowed, pending, signIn]);
  const storageKey = accountId ? historyPrefix + accountId : null;
  const [messages, setMessages] = useState<Message[]>(() =>
    storageKey && typeof window !== 'undefined' ? readHistory(storageKey) : [],
  );
  const mounted = useRef(false);
  const textarea = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);
  const bottom = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = textarea.current;
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${Math.min(element.scrollHeight, 120)}px`;
  }, [question]);
  function newChat() {
    if (busy.current) return;
    setMessages([]);
    setQuestion('');
    if (storageKey) saveHistory(storageKey, []);
    textarea.current?.focus();
  }
  async function send(value: string) {
    const text = value.trim();
    if (!text || busy.current || !allowed) return;
    busy.current = true;
    setLoading(true);
    setQuestion('');
    const next: Message[] = [...messages, { role: 'user', text }];
    setMessages(next);
    requestAnimationFrame(() => {
      const list = bottom.current?.parentElement;
      if (list) list.scrollTop = list.scrollHeight;
    });
    try {
      const result = await requestData<{ answer: string; products: Product[] }>('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: next.slice(-12).map((m) => ({ role: m.role, text: m.text.slice(0, 4000) })),
        }),
      });
      if (!mounted.current) return;
      const updated: Message[] = [
        ...next,
        { role: 'model', text: result.answer, products: result.products },
      ].slice(-40) as Message[];
      setMessages(updated);
      if (storageKey) saveHistory(storageKey, updated);
    } catch (error) {
      if (!mounted.current) return;
      notify('error', error instanceof Error ? error.message : 'Assistant unavailable.');
      setMessages(messages);
      setQuestion(text);
    } finally {
      busy.current = false;
      setLoading(false);
      requestAnimationFrame(() => {
        const list = bottom.current?.parentElement;
        if (list) list.scrollTop = list.scrollHeight;
      });
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void send(question);
  }
  return (
    <>
      <dialog
        ref={dialog}
        className={styles.dialog}
        data-dashboard={dashboard}
        data-maximized={maximized}
        onClose={() => {
          if (!dialog.current?.open) launcher.current?.focus({ preventScroll: true });
        }}
        aria-labelledby="assistant-title"
        onClick={(e) => {
          if (e.target === e.currentTarget && window.matchMedia('(max-width: 767px)').matches)
            dialog.current?.close();
        }}
      >
        <div className={styles.panel}>
          <header className={styles.header}>
            <div className={styles.symbol}>
              <IntelligentCart size={28} />
            </div>
            <div>
              <h2 id="assistant-title">nitya assistant</h2>
              <p>Your smart grocery companion</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label="New chat"
              title="New chat"
              disabled={loading || !messages.length}
              onClick={newChat}
            >
              <SquarePen size={20} />
            </Button>
            <div className={styles.resizeControl}>
              <Button
                variant="ghost"
                size="icon"
                aria-label={maximized ? 'Restore assistant' : 'Maximize assistant'}
                aria-pressed={maximized}
                onClick={() => setMaximized((value) => !value)}
              >
                {maximized ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
              </Button>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close assistant"
              onClick={() => dialog.current?.close()}
            >
              <X size={20} />
            </Button>
          </header>
          <div className={styles.messages} role="log" aria-live="polite">
            {!messages.length && (
              <div className={styles.intro}>
                <h3>What are we shopping for today?</h3>
                <p>Discover groceries, plan meals and find alternatives.</p>
                <div className={styles.suggestions}>
                  {suggestions.map((s) => (
                    <Button key={s} variant="outline" onClick={() => void send(s)}>
                      {s}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={m.role === 'user' ? styles.user : styles.answer}>
                <p>{m.text}</p>
                {m.products?.map((p) => (
                  <Link
                    key={p._id}
                    href={'/shop/' + encodeURIComponent(p._id)}
                    className={styles.product}
                    onClick={() => dialog.current?.close()}
                  >
                    <strong>{p.name}</strong>
                    <span>
                      {p.storeName} · {p.unit}
                    </span>
                    <span>
                      {money(salePrice(p))}{' '}
                      {p.discount > 0 && (
                        <>
                          <del>{money(p.price)}</del> · {p.discount}% off
                        </>
                      )}{' '}
                      · {p.stock} available
                    </span>
                  </Link>
                ))}
              </div>
            ))}
            {loading && (
              <p className={styles.wait}>
                <span className="button-spinner" /> Finding grocery suggestions…
              </p>
            )}
            <div ref={bottom} />
          </div>
          <form className={styles.form} onSubmit={submit} noValidate>
            <textarea
              aria-label="Grocery question"
              placeholder="Ask anything about groceries…"
              maxLength={1000}
              ref={textarea}
              rows={1}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === 'Enter' &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing &&
                  e.keyCode !== 229
                ) {
                  e.preventDefault();
                  void send(question);
                }
              }}
            />
            <Button
              variant="accent"
              size="icon"
              type="submit"
              aria-label="Send question"
              disabled={!question.trim()}
              loading={loading}
            >
              {!loading && <ArrowUp size={20} />}
            </Button>
          </form>
          <p className={styles.credit}>
            Powered by Google Gemini · Check suggestions before purchasing.
          </p>
        </div>
      </dialog>
    </>
  );
}
