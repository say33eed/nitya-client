'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUp, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { useAuthPrompt } from './auth-prompt';
import { Button } from './button';
import { notify } from './toast';
import { money, requestData, salePrice, type Product } from '@/lib/catalogue';
import styles from './grocery-assistant.module.css';
type Message = { role: 'user' | 'model'; text: string; products?: Product[] };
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
  if (path !== '/' && !path.startsWith('/shop') && path !== '/dashboard') return null;
  if (path === '/dashboard' && (!data?.user || data.user.role !== 'customer' || !data.user.active))
    return null;
  if (data?.user && data.user.role !== 'customer') return null;
  return (
    <Assistant
      key={data?.user.id ?? 'guest'}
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
  allowed,
  pending,
  signIn,
}: {
  allowed: boolean;
  pending: boolean;
  signIn: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const open = () => {
      if (pending) return;
      if (!allowed) {
        signIn();
        return;
      }
      if (dialog.current && !dialog.current.open) dialog.current.showModal();
    };
    window.addEventListener('nitya:open-assistant', open);
    return () => window.removeEventListener('nitya:open-assistant', open);
  }, [allowed, pending, signIn]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);
  const bottom = useRef<HTMLDivElement>(null);
  async function send(value: string) {
    const text = value.trim();
    if (!text || busy.current || !allowed) return;
    busy.current = true;
    setLoading(true);
    setQuestion('');
    const next: Message[] = [...messages, { role: 'user', text }];
    setMessages(next);
    requestAnimationFrame(() => bottom.current?.scrollIntoView({ block: 'nearest' }));
    try {
      const result = await requestData<{ answer: string; products: Product[] }>('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: next.slice(-12).map((m) => ({ role: m.role, text: m.text.slice(0, 4000) })),
        }),
      });
      setMessages([...next, { role: 'model', text: result.answer, products: result.products }]);
    } catch (error) {
      notify('error', error instanceof Error ? error.message : 'Assistant unavailable.');
      setMessages(messages);
      setQuestion(text);
    } finally {
      busy.current = false;
      setLoading(false);
      requestAnimationFrame(() => bottom.current?.scrollIntoView({ block: 'nearest' }));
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
        aria-labelledby="assistant-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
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
                {suggestions.map((s) => (
                  <Button key={s} variant="outline" onClick={() => void send(s)}>
                    {s}
                  </Button>
                ))}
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
              rows={2}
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
