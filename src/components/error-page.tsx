import Link from 'next/link';
import { ArrowLeft, RefreshCw, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/button';

type Props = { kind: 'not-found' | 'error'; dashboard?: boolean; retry?: () => void };

export function ErrorPage({ kind, dashboard = false, retry }: Props) {
  const missing = kind === 'not-found';
  return (
    <main className="error-page" aria-labelledby="error-title">
      <div className="error-panel">
        {missing ? (
          <div className="error-code" aria-hidden="true">
            <span>4</span>
            <svg viewBox="0 0 64 64" className="error-mark">
              <rect width="64" height="64" rx="18" fill="#c5f36b" />
              <path
                d="M17 46V28a15 15 0 0 1 30 0v18"
                fill="none"
                stroke="#080808"
                strokeWidth="9"
                strokeLinecap="round"
              />
            </svg>
            <span>4</span>
          </div>
        ) : (
          <div className="error-symbol">
            <TriangleAlert size={34} strokeWidth={1.5} aria-hidden="true" />
          </div>
        )}
        <p className="error-kicker">{missing ? '404 / Page not found' : 'Unexpected error'}</p>
        <h1 id="error-title">{missing ? 'Page not found.' : 'Something went wrong.'}</h1>
        <p className="error-copy">
          {missing
            ? 'The page you are looking for may have moved or no longer exists.'
            : 'We could not load this page. Please try again.'}
        </p>
        <div className="error-actions">
          {retry && (
            <Button onClick={retry}>
              <RefreshCw size={17} aria-hidden="true" />
              Try again
            </Button>
          )}
          <Link
            className={`button button-${retry ? 'outline' : 'primary'} button-md`}
            href={dashboard ? '/dashboard' : '/'}
          >
            <ArrowLeft size={17} aria-hidden="true" />
            {dashboard ? 'Back to dashboard' : 'Back to home'}
          </Link>
          {missing && (
            <Link className="button button-outline button-md" href="/shop">
              Browse shop
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
