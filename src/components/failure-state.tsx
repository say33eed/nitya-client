'use client';

import { usePathname } from 'next/navigation';
import { ErrorPanel } from './error-page';
import { messageKind, type FailureKind } from '@/lib/failure';

export function FailureState({
  error,
  title,
  retry,
  busy,
  kind,
}: {
  error: string;
  title?: string;
  retry?: () => void;
  busy?: boolean;
  kind?: FailureKind;
}) {
  const pathname = usePathname();
  const actual = kind ?? messageKind(error);
  const dashboard = pathname === '/dashboard' || pathname.startsWith('/dashboard/');
  const next =
    typeof window === 'undefined' ? pathname : window.location.pathname + window.location.search;
  return (
    <ErrorPanel
      compact
      kind={actual}
      title={actual === 'error' || actual === 'unavailable' ? title : undefined}
      description={error}
      retry={retry}
      busy={busy}
      dashboard={dashboard}
      signInNext={next}
      showBack={actual === 'forbidden' || actual === 'not-found'}
    />
  );
}
