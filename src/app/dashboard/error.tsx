'use client';

import { ErrorPage } from '@/components/error-page';

export default function ErrorBoundary({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorPage kind="error" dashboard retry={reset} />;
}
