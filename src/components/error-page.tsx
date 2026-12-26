import Link from 'next/link';
import {
  ArrowLeft,
  RefreshCw,
  TriangleAlert,
  CloudOff,
  LockKeyhole,
  ShieldAlert,
  Clock,
  SearchX,
} from 'lucide-react';
import { Button } from '@/components/button';
import { authHref } from '@/lib/auth-destination';
import type { FailureKind } from '@/lib/failure';
import { RouteRetry } from './route-retry';

const states = {
  'not-found': {
    icon: SearchX,
    kicker: '404 / Page not found',
    title: 'Page not found.',
    copy: 'The page you are looking for may have moved or no longer exists.',
  },
  error: {
    icon: TriangleAlert,
    kicker: 'Unexpected error',
    title: 'Something went wrong.',
    copy: 'We could not load this page. Please try again.',
  },
  unavailable: {
    icon: CloudOff,
    kicker: 'Service unavailable',
    title: 'We’ll be right back.',
    copy: 'We could not connect to our service. Check your connection and try again in a moment.',
  },
  'sign-in': {
    icon: LockKeyhole,
    kicker: 'Authentication required',
    title: 'Sign in to continue.',
    copy: 'Sign in to access your account securely.',
  },
  forbidden: {
    icon: ShieldAlert,
    kicker: 'Access restricted',
    title: 'You don’t have access.',
    copy: 'This area is not available for your current account or role.',
  },
  blocked: {
    icon: ShieldAlert,
    kicker: 'Account restricted',
    title: 'Your account is blocked.',
    copy: 'Contact an administrator if you believe this is a mistake.',
  },
  'rate-limit': {
    icon: Clock,
    kicker: 'Please wait',
    title: 'Too many requests.',
    copy: 'Give us a moment before trying again.',
  },
} satisfies Record<
  FailureKind,
  { icon: typeof TriangleAlert; kicker: string; title: string; copy: string }
>;

type Props = {
  kind: FailureKind;
  dashboard?: boolean;
  retry?: () => void;
  retryCurrent?: boolean;
  title?: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  signInNext?: string;
  compact?: boolean;
  busy?: boolean;
  showBack?: boolean;
  showShop?: boolean;
};

export function ErrorPanel({
  kind,
  dashboard = false,
  retry,
  retryCurrent,
  title,
  description,
  backHref,
  backLabel,
  signInNext,
  compact = false,
  busy = false,
  showBack = true,
  showShop = false,
}: Props) {
  const state = states[kind];
  const Icon = state.icon;
  const signIn = kind === 'sign-in';
  const canRetry = !signIn && kind !== 'blocked' && (retry || retryCurrent);
  const Heading = compact ? 'h2' : 'h1';
  return (
    <div
      className={`error-panel${compact ? ' error-panel-compact' : ''}`}
      role={compact ? 'alert' : undefined}
    >
      {kind === 'not-found' && !compact ? (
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
          <Icon size={compact ? 26 : 34} strokeWidth={1.5} aria-hidden="true" />
        </div>
      )}
      {!compact && <p className="error-kicker">{state.kicker}</p>}
      <Heading>{title ?? state.title}</Heading>
      <p className="error-copy">{description ?? state.copy}</p>
      <div className="error-actions">
        {signIn && (
          <Link
            className="button button-accent button-md"
            href={authHref('/login', signInNext ?? '/dashboard')}
          >
            Sign in
          </Link>
        )}
        {canRetry &&
          (retry ? (
            <Button variant="primary" disabled={busy} onClick={retry}>
              <RefreshCw size={17} aria-hidden="true" /> Try again
            </Button>
          ) : (
            <RouteRetry />
          ))}
        {showBack && (
          <Link
            className={`button button-${canRetry || signIn ? 'outline' : 'primary'} button-md`}
            href={backHref ?? (dashboard ? '/dashboard' : '/')}
          >
            <ArrowLeft size={17} aria-hidden="true" />
            {backLabel ?? (dashboard ? 'Back to dashboard' : 'Back to home')}
          </Link>
        )}
        {showShop && (
          <Link className="button button-outline button-md" href="/shop">
            Browse shop
          </Link>
        )}
      </div>
    </div>
  );
}

export function ErrorPage(props: Props) {
  return (
    <main className="error-page" aria-label={props.title ?? states[props.kind].title}>
      <ErrorPanel
        {...props}
        showShop={
          props.showShop ?? (props.kind === 'not-found' && !props.dashboard && !props.backHref)
        }
      />
    </main>
  );
}
